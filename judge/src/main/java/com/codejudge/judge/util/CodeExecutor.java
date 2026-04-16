package com.codejudge.judge.util;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

public class CodeExecutor {

    private static final Path TEMP_DIR = Paths.get("temp");
    private static final String FILE_NAME = "Solution";
    private static final String DOCKER_IMAGE = "codejudge-sandbox:latest";

    static {
        try {
            Files.createDirectories(TEMP_DIR);
        } catch (IOException e) {
            throw new RuntimeException(e);
        }
    }

    public static ExecutionResult execute(
            String language,
            String code,
            String input,
            int timeLimit
    ) throws Exception {
        Path workspace = Files.createDirectories(TEMP_DIR.resolve(UUID.randomUUID().toString()));

        try {
            if (isDockerAvailable()) {
                return executeWithDocker(workspace, language, code, input, timeLimit);
            }

            return executeLocally(workspace, language, code, input, timeLimit);
        } finally {
            deleteDirectory(workspace);
        }
    }

    private static ExecutionResult executeWithDocker(
            Path workspace,
            String language,
            String code,
            String input,
            int timeLimit
    ) throws Exception {
        writeSourceFile(workspace, language, code);

        if ("cpp".equals(language)) {
            ProcessResult compileResult = runProcess(
                    dockerCommand(workspace, "g++ Solution.cpp -o solution"),
                    null,
                    Math.max(timeLimit, 10_000)
            );

            if (compileResult.exitCode != 0) {
                return ExecutionResult.compilationError(compileResult.error);
            }

            return toExecutionResult(runProcess(dockerCommand(workspace, "./solution"), input, timeLimit));
        }

        if ("java".equals(language)) {
            ProcessResult compileResult = runProcess(
                    dockerCommand(workspace, "javac Solution.java"),
                    null,
                    Math.max(timeLimit, 10_000)
            );

            if (compileResult.exitCode != 0) {
                return ExecutionResult.compilationError(compileResult.error);
            }

            return toExecutionResult(runProcess(
                    dockerCommand(workspace, "java -cp /workspace Solution"),
                    input,
                    timeLimit
            ));
        }

        if ("python".equals(language)) {
            return toExecutionResult(runProcess(
                    dockerCommand(workspace, "python3 Solution.py"),
                    input,
                    timeLimit
            ));
        }

        throw new RuntimeException("Unsupported language");
    }

    private static ExecutionResult executeLocally(
            Path workspace,
            String language,
            String code,
            String input,
            int timeLimit
    ) throws Exception {
        writeSourceFile(workspace, language, code);

        if ("python".equals(language)) {
            return toExecutionResult(
                    runProcess(List.of("python", workspace.resolve(FILE_NAME + ".py").toString()), input, timeLimit)
            );
        }

        if ("cpp".equals(language)) {
            ProcessResult compileResult = runProcess(
                    List.of(
                            "g++",
                            workspace.resolve(FILE_NAME + ".cpp").toString(),
                            "-o",
                            workspace.resolve("solution").toString()
                    ),
                    null,
                    Math.max(timeLimit, 10_000)
            );

            if (compileResult.exitCode != 0) {
                return ExecutionResult.compilationError(compileResult.error);
            }

            return toExecutionResult(
                    runProcess(List.of(workspace.resolve("solution").toString()), input, timeLimit)
            );
        }

        if ("java".equals(language)) {
            ProcessResult compileResult = runProcess(
                    List.of("javac", workspace.resolve(FILE_NAME + ".java").toString()),
                    null,
                    Math.max(timeLimit, 10_000)
            );

            if (compileResult.exitCode != 0) {
                return ExecutionResult.compilationError(compileResult.error);
            }

            return toExecutionResult(
                    runProcess(List.of("java", "-cp", workspace.toString(), FILE_NAME), input, timeLimit)
            );
        }

        throw new RuntimeException("Unsupported language");
    }

    private static List<String> dockerCommand(Path workspace, String command) {
        return List.of(
                "docker", "run", "--rm", "-i",
                "--network", "none",
                "--memory", "256m",
                "--cpus", "1",
                "-v", workspace.toAbsolutePath() + ":/workspace",
                "-w", "/workspace",
                DOCKER_IMAGE,
                "sh", "-lc", command
        );
    }

    private static void writeSourceFile(Path workspace, String language, String code) throws IOException {
        String extension;

        switch (language) {
            case "python" -> extension = ".py";
            case "cpp" -> extension = ".cpp";
            case "java" -> extension = ".java";
            default -> throw new RuntimeException("Unsupported language");
        }

        Files.writeString(workspace.resolve(FILE_NAME + extension), code);
    }

    private static boolean isDockerAvailable() {
        try {
            Process process = new ProcessBuilder("docker", "image", "inspect", DOCKER_IMAGE).start();
            return process.waitFor(3, TimeUnit.SECONDS) && process.exitValue() == 0;
        } catch (Exception ignored) {
            return false;
        }
    }

    private static ProcessResult runProcess(List<String> command, String input, long timeoutMs) throws Exception {
        Process process = new ProcessBuilder(command).start();

        if (input != null) {
            try (BufferedWriter writer = new BufferedWriter(new OutputStreamWriter(process.getOutputStream()))) {
                writer.write(input);
                writer.flush();
            }
        } else {
            process.getOutputStream().close();
        }

        long startTime = System.currentTimeMillis();
        ExecutorService executor = Executors.newSingleThreadExecutor();
        Future<Integer> future = executor.submit(() -> process.waitFor());

        try {
            int exitCode = future.get(timeoutMs, TimeUnit.MILLISECONDS);
            long executionTime = System.currentTimeMillis() - startTime;
            executor.shutdown();

            return new ProcessResult(
                    exitCode,
                    readStream(process.getInputStream()),
                    readStream(process.getErrorStream()),
                    executionTime,
                    false
            );
        } catch (TimeoutException e) {
            process.destroyForcibly();
            executor.shutdownNow();
            return new ProcessResult(-1, "", "", timeoutMs, true);
        }
    }

    private static ExecutionResult toExecutionResult(ProcessResult result) {
        if (result.timedOut) {
            return ExecutionResult.tle();
        }

        if (result.exitCode != 0 && !result.error.isEmpty()) {
            return ExecutionResult.runtimeError(result.error);
        }

        if (!result.error.isEmpty()) {
            return ExecutionResult.runtimeError(result.error);
        }

        return ExecutionResult.success(result.output, result.executionTime);
    }

    private static String readStream(InputStream stream) throws IOException {
        BufferedReader reader = new BufferedReader(new InputStreamReader(stream));
        StringBuilder sb = new StringBuilder();
        String line;

        while ((line = reader.readLine()) != null) {
            sb.append(line).append("\n");
        }

        return sb.toString().trim();
    }

    private static void deleteDirectory(Path directory) {
        try {
            if (Files.notExists(directory)) {
                return;
            }

            Files.walk(directory)
                    .sorted(Comparator.reverseOrder())
                    .forEach(path -> {
                        try {
                            Files.deleteIfExists(path);
                        } catch (IOException ignored) {
                        }
                    });
        } catch (IOException ignored) {
        }
    }

    private record ProcessResult(int exitCode, String output, String error, long executionTime, boolean timedOut) {
    }
}
