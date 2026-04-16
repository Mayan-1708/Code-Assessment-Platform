package com.codejudge.judge.service;

import com.codejudge.judge.model.Problem;
import com.codejudge.judge.model.TestCase;
import com.codejudge.judge.repository.ProblemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProblemService {

    private static final String PROBLEMS_CACHE = "problems-v2";
    private static final String PROBLEM_BY_ID_CACHE = "problem-by-id-v2";

    private final ProblemRepository problemRepository;

    @Cacheable(PROBLEMS_CACHE)
    public List<Problem> getAllProblems() {
        return problemRepository.findAll();
    }

    @Cacheable(value = PROBLEM_BY_ID_CACHE, key = "#id")
    public Problem getProblemById(String id) {
        return problemRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Problem not found"));
    }

    @CacheEvict(value = {PROBLEMS_CACHE, PROBLEM_BY_ID_CACHE}, allEntries = true)
    public Problem createProblem(Problem problem) {
        return problemRepository.save(problem);
    }

    @CacheEvict(value = {PROBLEMS_CACHE, PROBLEM_BY_ID_CACHE}, allEntries = true)
    public void deleteProblem(String id) {
        if (!problemRepository.existsById(id)) {
            throw new RuntimeException("Problem not found");
        }

        problemRepository.deleteById(id);
    }

    @CacheEvict(value = {PROBLEMS_CACHE, PROBLEM_BY_ID_CACHE}, allEntries = true)
    public Problem deleteTestCase(String id, String testcaseType, int testcaseIndex) {
        Problem problem = getProblemById(id);
        List<TestCase> testCases;

        if ("sample".equalsIgnoreCase(testcaseType)) {
            testCases = problem.getSampleTestcases();
        } else if ("hidden".equalsIgnoreCase(testcaseType)) {
            testCases = problem.getHiddenTestcases();
        } else {
            throw new RuntimeException("Invalid testcase type");
        }

        if (testCases == null || testcaseIndex < 0 || testcaseIndex >= testCases.size()) {
            throw new RuntimeException("Testcase not found");
        }

        testCases.remove(testcaseIndex);
        return problemRepository.save(problem);
    }
}
