package com.codejudge.judge.service;

import com.codejudge.judge.messaging.SubmissionMessage;
import com.codejudge.judge.model.Problem;
import com.codejudge.judge.model.Submission;
import com.codejudge.judge.model.SubmissionResult;
import com.codejudge.judge.model.TestCase;
import com.codejudge.judge.repository.SubmissionRepository;
import com.codejudge.judge.util.CodeExecutor;
import com.codejudge.judge.util.ExecutionResult;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class JudgeService {

    private final ProblemService problemService;
    private final SubmissionRepository submissionRepository;
    private final KafkaTemplate<String, SubmissionMessage> kafkaTemplate;
    private final SubmissionAwaiter submissionAwaiter;

    @Value("${app.kafka.submission-topic}")
    private String submissionTopic;

    @Value("${app.kafka.await-result-timeout-ms:1500}")
    private long awaitResultTimeoutMs;

    public Submission submit(
            String problemId,
            String username,
            String language,
            String code
    ) {
        problemService.getProblemById(problemId);

        Submission submission = Submission.builder()
                .problemId(problemId)
                .username(username)
                .language(language)
                .code(code)
                .status("Queued")
                .queueStatus("QUEUED")
                .executionTime(0)
                .memoryUsed(0)
                .results(new ArrayList<>())
                .createdAt(Instant.now())
                .build();

        submission = submissionRepository.save(submission);

        try {
            kafkaTemplate.send(submissionTopic, submission.getId(), new SubmissionMessage(submission.getId()))
                    .get(5, TimeUnit.SECONDS);

            Submission processedSubmission = submissionAwaiter.await(submission.getId(), awaitResultTimeoutMs);
            if (processedSubmission != null) {
                return processedSubmission;
            }
        } catch (Exception exception) {
            log.warn("Kafka queue unavailable, falling back to direct execution for submission {}", submission.getId(), exception);
            return processSubmissionSynchronously(submission.getId());
        }

        return submissionRepository.findById(submission.getId()).orElse(submission);
    }

    public Submission processQueuedSubmission(String submissionId) throws Exception {
        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new RuntimeException("Submission not found"));

        if ("COMPLETED".equals(submission.getQueueStatus())) {
            return submission;
        }

        submission.setQueueStatus("PROCESSING");
        submission.setStatus("Processing");
        submission.setStartedAt(Instant.now());
        submissionRepository.save(submission);

        Submission processedSubmission = executeSubmission(submission);
        submissionAwaiter.complete(processedSubmission.getId(), processedSubmission);
        return processedSubmission;
    }

    public Submission processSubmissionSynchronously(String submissionId) {
        try {
            return processQueuedSubmission(submissionId);
        } catch (Exception exception) {
            markSubmissionFailed(submissionId, exception);
            return submissionRepository.findById(submissionId)
                    .orElseThrow(() -> new RuntimeException("Submission not found"));
        }
    }

    public void markSubmissionFailed(String submissionId, Exception exception) {
        submissionRepository.findById(submissionId).ifPresent(submission -> {
            submission.setQueueStatus("FAILED");
            submission.setStatus("System Error");
            submission.setProcessingError(exception.getMessage());
            submission.setCompletedAt(Instant.now());
            Submission savedSubmission = submissionRepository.save(submission);
            submissionAwaiter.complete(submissionId, savedSubmission);
        });
    }

    private Submission executeSubmission(Submission submission) throws Exception {
        Problem problem = problemService.getProblemById(submission.getProblemId());

        List<TestCase> sample =
                problem.getSampleTestcases() != null
                        ? problem.getSampleTestcases()
                        : new ArrayList<>();

        List<TestCase> hidden =
                problem.getHiddenTestcases() != null
                        ? problem.getHiddenTestcases()
                        : new ArrayList<>();

        List<TestCase> allTestcases = new ArrayList<>();
        allTestcases.addAll(sample);
        allTestcases.addAll(hidden);

        if (allTestcases.isEmpty()) {
            throw new RuntimeException("No testcases found");
        }

        List<SubmissionResult> results = new ArrayList<>();

        String finalStatus = "Accepted";
        long maxTime = 0;
        String compilationError = null;

        for (int i = 0; i < allTestcases.size(); i++) {
            TestCase tc = allTestcases.get(i);
            boolean isSample = i < sample.size();

            ExecutionResult executionResult =
                    CodeExecutor.execute(
                            submission.getLanguage(),
                            submission.getCode(),
                            tc.getInput(),
                            problem.getTimeLimit()
                    );

            if (executionResult.getStatus().equals("COMPILATION_ERROR")) {
                finalStatus = "Compilation Error";
                compilationError = executionResult.getError();
                break;
            }

            if (executionResult.getStatus().equals("TLE")) {
                finalStatus = "TLE";
                results.add(SubmissionResult.builder()
                        .testcaseNumber(i + 1)
                        .status("TLE")
                        .build());
                break;
            }

            if (executionResult.getStatus().equals("RUNTIME_ERROR")) {
                finalStatus = "Runtime Error";
                results.add(SubmissionResult.builder()
                        .testcaseNumber(i + 1)
                        .status("Runtime Error")
                        .build());
                break;
            }

            String expected = normalize(tc.getOutput());
            String userOutput = normalize(executionResult.getOutput());

            maxTime = Math.max(maxTime, executionResult.getExecutionTime());

            if (!expected.equals(userOutput)) {
                finalStatus = "Wrong Answer";

                SubmissionResult result = SubmissionResult.builder()
                        .testcaseNumber(i + 1)
                        .status("Wrong Answer")
                        .time(executionResult.getExecutionTime())
                        .build();

                if (isSample) {
                    result.setExpectedOutput(expected);
                    result.setUserOutput(userOutput);
                }

                results.add(result);
                break;
            }

            results.add(
                    SubmissionResult.builder()
                            .testcaseNumber(i + 1)
                            .status("Passed")
                            .time(executionResult.getExecutionTime())
                            .build()
            );
        }

        Submission processedSubmission = Submission.builder()
                .id(submission.getId())
                .problemId(submission.getProblemId())
                .username(submission.getUsername())
                .language(submission.getLanguage())
                .code(submission.getCode())
                .status(finalStatus)
                .queueStatus("COMPLETED")
                .executionTime(maxTime)
                .memoryUsed(0)
                .compilationError(compilationError)
                .processingError(null)
                .results(results)
                .createdAt(submission.getCreatedAt())
                .startedAt(submission.getStartedAt() != null ? submission.getStartedAt() : Instant.now())
                .completedAt(Instant.now())
                .build();

        return submissionRepository.save(processedSubmission);
    }

    private String normalize(String s) {
        if (s == null) {
            return "";
        }

        return s.trim().replace("\r\n", "\n");
    }
}
