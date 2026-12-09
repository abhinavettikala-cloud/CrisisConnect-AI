const AgentLog = require('../models/AgentLog');
const { emitEvent } = require('../services/notificationService');

class BaseAgent {
  constructor(agentName, options = {}) {
    this.agentName = agentName;
    this.timeoutMs = options.timeoutMs || 15000;
    this.maxRetries = options.maxRetries ?? 2;
  }

  async executeTask(/* input */) {
    throw new Error(`${this.agentName} must implement executeTask(input)`);
  }

  async run(input = {}, context = {}) {
    const startTime = Date.now();
    const workflowRunId = context.workflowRunId || input.workflowRunId || null;
    const taskName = context.task || `${this.agentName}.run`;

    emitEvent('agentStatusUpdated', {
      agentName: this.agentName,
      status: 'running',
      workflowRunId,
      task: taskName,
    });

    let lastError = null;
    let result = null;
    const maxAttempts = 1 + (context.disableRetry ? 0 : this.maxRetries);

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error(`${this.agentName} timed out after ${this.timeoutMs}ms`)), this.timeoutMs)
        );
        result = await Promise.race([this.executeTask(input, context), timeoutPromise]);
        lastError = null;
        break;
      } catch (err) {
        lastError = err;
        const isTransient = err.isTransient !== false && attempt < maxAttempts;
        if (!isTransient) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 150 * attempt));
      }
    }

    const durationMs = Date.now() - startTime;
    const finalResult = lastError
      ? {
          agent: this.agentName,
          status: 'failed',
          data: {},
          warnings: [],
          error: lastError.message || 'Agent execution failed',
          durationMs,
        }
      : {
          agent: this.agentName,
          status: result.status || 'success',
          data: result.data || {},
          warnings: Array.isArray(result.warnings) ? result.warnings : [],
          error: result.error || null,
          durationMs,
        };

    try {
      await AgentLog.create({
        agentName: this.agentName,
        workflowRunId,
        task: taskName,
        input: this._sanitizeForLog(input),
        output: this._sanitizeForLog(finalResult.data),
        status: finalResult.status,
        error: finalResult.error,
        durationMs,
        timestamp: new Date(),
      });
    } catch (logErr) {
      console.error(`[${this.agentName}] Failed to write AgentLog:`, logErr.message);
    }

    emitEvent('agentStatusUpdated', {
      agentName: this.agentName,
      status: finalResult.status,
      workflowRunId,
      durationMs,
      error: finalResult.error,
    });

    return finalResult;
  }

  _sanitizeForLog(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    try {
      const str = JSON.stringify(obj);
      if (str.length > 4000) {
        return { truncated: true, preview: str.slice(0, 500) };
      }
      return JSON.parse(str);
    } catch {
      return { unserializable: true };
    }
  }
}

module.exports = BaseAgent;
