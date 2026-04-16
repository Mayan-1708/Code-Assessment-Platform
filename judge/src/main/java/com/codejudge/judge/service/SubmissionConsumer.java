package com.codejudge.judge.service;

import com.codejudge.judge.messaging.SubmissionMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class SubmissionConsumer {

    private final JudgeService judgeService;

    @KafkaListener(topics = "${app.kafka.submission-topic}", groupId = "${spring.kafka.consumer.group-id}")
    public void consume(SubmissionMessage message) {
        try {
            judgeService.processQueuedSubmission(message.getSubmissionId());
        } catch (Exception exception) {
            log.error("Failed to process queued submission {}", message.getSubmissionId(), exception);
            judgeService.markSubmissionFailed(message.getSubmissionId(), exception);
        }
    }
}
