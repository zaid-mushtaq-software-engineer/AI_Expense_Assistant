package com.expenseassistant.security;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.stereotype.Component;

@Component
public class InMemoryRateLimiter {

    private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();

    /**
     * @return true if the request is allowed within the window
     */
    public boolean tryAcquire(String key, int maxRequests, int windowSeconds) {
        if (maxRequests <= 0 || windowSeconds <= 0) {
            return true;
        }
        long nowEpochSec = System.currentTimeMillis() / 1000L;
        Window window =
                windows.compute(
                        key,
                        (k, existing) -> {
                            if (existing == null || nowEpochSec - existing.windowStartEpochSec >= windowSeconds) {
                                return new Window(nowEpochSec, new AtomicInteger(1));
                            }
                            existing.count.incrementAndGet();
                            return existing;
                        });
        return window.count.get() <= maxRequests;
    }

    void reset() {
        windows.clear();
    }

    private static final class Window {
        private final long windowStartEpochSec;
        private final AtomicInteger count;

        private Window(long windowStartEpochSec, AtomicInteger count) {
            this.windowStartEpochSec = windowStartEpochSec;
            this.count = count;
        }
    }
}