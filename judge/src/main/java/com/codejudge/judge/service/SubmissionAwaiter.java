package com.codejudge.judge.service;

import com.codejudge.judge.model.Submission;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

@Component
public class SubmissionAwaiter {

    private final Map<String, CompletableFuture<Submission>> awaitingSubmissions = new ConcurrentHashMap<>();

    public Submission await(String submissionId, long timeoutMs) {
        CompletableFuture<Submission> future = awaitingSubmissions.computeIfAbsent(
                submissionId,
                key -> new CompletableFuture<>()
        );

        try {
            return future.get(timeoutMs, TimeUnit.MILLISECONDS);
        } catch (Exception ignored) {
            return null;
        } finally {
            awaitingSubmissions.remove(submissionId);
        }
    }

    public void complete(String submissionId, Submission submission) {
        awaitingSubmissions
                .computeIfAbsent(submissionId, key -> new CompletableFuture<>())
                .complete(submission);
    }
}
