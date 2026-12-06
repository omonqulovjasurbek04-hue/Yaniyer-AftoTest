/**
 * Background job management service.
 * In a real production environment, use a proper queue system like BullMQ, RabbitMQ, or AWS SQS.
 * This is a simple in-process job scheduler for development and small deployments.
 */

type JobHandler = () => Promise<void> | void;

interface Job {
  name: string;
  handler: JobHandler;
  interval: number; // milliseconds
  runImmediately?: boolean;
  lastRun?: number;
  running?: boolean;
  errors?: number;
}

class BackgroundJobService {
  private jobs = new Map<string, Job>();
  private timers = new Map<string, NodeJS.Timeout>();
  private stopped = false;

  /**
   * Register a recurring background job.
   * 
   * @example
   * backgroundJobs.register({
   *   name: 'cleanup-expired-orders',
   *   handler: async () => { ... },
   *   interval: 5 * 60 * 1000, // 5 minutes
   *   runImmediately: true
   * });
   */
  register(job: Omit<Job, "lastRun" | "running" | "errors">): void {
    if (this.stopped) {
      console.warn(`Job ${job.name} not registered: service is stopped`);
      return;
    }

    this.jobs.set(job.name, {
      ...job,
      lastRun: undefined,
      running: false,
      errors: 0,
    });

    console.log(`📋 Background job registered: ${job.name} (every ${job.interval / 1000}s)`);

    if (job.runImmediately) {
      this.runJob(job.name);
    }

    // Schedule recurring execution
    const timer = setInterval(() => {
      this.runJob(job.name);
    }, job.interval);

    this.timers.set(job.name, timer);
  }

  /**
   * Run a job immediately (useful for manual triggers or testing).
   */
  async runJob(name: string): Promise<void> {
    const job = this.jobs.get(name);
    if (!job) {
      console.warn(`Job ${name} not found`);
      return;
    }

    if (job.running) {
      console.log(`⏭️  Job ${name} still running, skipping this interval`);
      return;
    }

    job.running = true;
    const startTime = Date.now();

    try {
      await job.handler();
      job.lastRun = Date.now();
      job.errors = 0;

      const duration = Date.now() - startTime;
      console.log(`✅ Job ${name} completed in ${duration}ms`);
    } catch (error) {
      job.errors = (job.errors || 0) + 1;
      console.error(`❌ Job ${name} failed (error count: ${job.errors}):`, error);

      // Stop job after 10 consecutive errors
      if (job.errors >= 10) {
        console.error(`🛑 Job ${name} disabled after ${job.errors} errors`);
        this.stop(name);
      }
    } finally {
      job.running = false;
    }
  }

  /**
   * Stop a specific job.
   */
  stop(name: string): void {
    const timer = this.timers.get(name);
    if (timer) {
      clearInterval(timer);
      this.timers.delete(name);
      console.log(`🛑 Job ${name} stopped`);
    }
    this.jobs.delete(name);
  }

  /**
   * Stop all jobs (call on server shutdown).
   */
  stopAll(): void {
    this.stopped = true;
    for (const [name, timer] of this.timers.entries()) {
      clearInterval(timer);
      console.log(`🛑 Job ${name} stopped`);
    }
    this.timers.clear();
    this.jobs.clear();
  }

  /**
   * Get status of all jobs.
   */
  getStatus(): Array<{
    name: string;
    interval: number;
    lastRun?: number;
    running: boolean;
    errors: number;
  }> {
    return Array.from(this.jobs.values()).map((job) => ({
      name: job.name,
      interval: job.interval,
      lastRun: job.lastRun,
      running: job.running || false,
      errors: job.errors || 0,
    }));
  }
}

export const backgroundJobs = new BackgroundJobService();

/**
 * Initialize default background jobs.
 * Call this once at server startup.
 */
export const initBackgroundJobs = (): void => {
  // Update leaderboard cache every minute
  backgroundJobs.register({
    name: "update-leaderboard-cache",
    handler: async () => {
      const { warmupLeaderboardCache } = await import("./leaderboard.service");
      await warmupLeaderboardCache();
    },
    interval: 60 * 1000,
    runImmediately: true,
  });

  console.log("✅ Background jobs initialized");
};
