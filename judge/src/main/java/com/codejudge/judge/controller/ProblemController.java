package com.codejudge.judge.controller;

import com.codejudge.judge.model.Problem;
import com.codejudge.judge.service.ProblemService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/problems")
@RequiredArgsConstructor
public class ProblemController {

    private final ProblemService problemService;

    @GetMapping
    public List<Problem> getAll() {
        return problemService.getAllProblems();
    }

    @GetMapping("/{id}")
    public Problem getById(@PathVariable String id) {
        return problemService.getProblemById(id);
    }

    @PostMapping("/create")
    public Problem createProblem(
            @RequestBody Problem problem,
            Authentication authentication
    ) {
        problem.setCreatedBy(authentication.getName());
        return problemService.createProblem(problem);
    }

    @DeleteMapping("/{id}")
    public void deleteProblem(@PathVariable String id) {
        problemService.deleteProblem(id);
    }

    @DeleteMapping("/{id}/testcases/{testcaseType}/{testcaseIndex}")
    public Problem deleteTestCase(
            @PathVariable String id,
            @PathVariable String testcaseType,
            @PathVariable int testcaseIndex
    ) {
        return problemService.deleteTestCase(id, testcaseType, testcaseIndex);
    }
}
