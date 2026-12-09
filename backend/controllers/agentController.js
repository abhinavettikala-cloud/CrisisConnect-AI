const mongoose = require('mongoose');
const AgentLog = require('../models/AgentLog');
const ReliefRequest = require('../models/ReliefRequest');
const WorkflowRun = require('../models/WorkflowRun');
const agentOrchestrator = require('../orchestration/agentOrchestrator');
const deliveryAgent = require('../agents/deliveryAgent');
const { sendSuccess, sendError } = require('../utils/response');

const AGENT_DEFINITIONS = [
  { agentId: 'AGT-WEATHER', agentName: 'WeatherAgent', role: 'Meteorological & Hazard Analysis' },
  { agentId: 'AGT-EMERGENCY', agentName: 'EmergencyAssessmentAgent', role: 'Severity Scoring & Triage' },
  { agentId: 'AGT-SUPPLY', agentName: 'SupplyAgent', role: 'Inventory & Warehouse Allocation' },
  { agentId: 'AGT-VEHICLE', agentName: 'VehicleAgent', role: 'Fleet Capacity & Dispatch Selection' },
  { agentId: 'AGT-ROUTE', agentName: 'RouteOptimizationAgent', role: 'OSRM Routing & Hazard Check' },
  { agentId: 'AGT-DELIVERY', agentName: 'DeliveryAgent', role: 'Delivery Execution & Tracking' },
  { agentId: 'AGT-COORDINATOR', agentName: 'CoordinatorAgent', role: 'Swarm Orchestration & Synthesis' },
];

async function findReliefRequest(id) {
  if (!id) return null;
  if (mongoose.Types.ObjectId.isValid(id)) {
    const byObj = await ReliefRequest.findById(id);
    if (byObj) return byObj;
  }
  return ReliefRequest.findOne({ requestId: id });
}

async function getAgentStatus(req, res, next) {
  try {
    const statuses = await Promise.all(
      AGENT_DEFINITIONS.map(async (def) => {
        const latestLog = await AgentLog.findOne({ agentName: def.agentName })
          .sort({ timestamp: -1 })
          .lean();
        return {
          ...def,
          status: latestLog ? latestLog.status : 'idle',
          lastTask: latestLog?.task || null,
          lastExecutionTime: latestLog?.timestamp || null,
          lastDurationMs: latestLog?.durationMs ?? null,
          lastError: latestLog?.error || null,
        };
      })
    );

    return sendSuccess(res, statuses);
  } catch (err) {
    return next(err);
  }
}

async function getAgentLogs(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    const filter = {};
    if (req.query.agentName) filter.agentName = req.query.agentName;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.workflowRunId) filter.workflowRunId = req.query.workflowRunId;

    const logs = await AgentLog.find(filter)
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return sendSuccess(res, logs);
  } catch (err) {
    return next(err);
  }
}

async function analyzeEmergency(req, res, next) {
  try {
    const targetId = req.body.requestId || req.body.reliefRequestId;
    const reliefRequest = await findReliefRequest(targetId);
    if (!reliefRequest) {
      return sendError(res, 'Relief request not found.', 404);
    }

    const result = await agentOrchestrator.runEmergencyAnalysis(reliefRequest);
    return sendSuccess(res, result, 'Emergency and weather analysis completed');
  } catch (err) {
    return next(err);
  }
}

async function coordinateDelivery(req, res, next) {
  try {
    const targetId = req.body.requestId || req.body.reliefRequestId;
    const reliefRequest = await findReliefRequest(targetId);
    if (!reliefRequest) {
      return sendError(res, 'Relief request not found.', 404);
    }

    const result = await agentOrchestrator.runDeliveryCoordination(reliefRequest);
    return sendSuccess(
      res,
      result,
      result.plan.readiness === 'blocked'
        ? 'Delivery plan blocked due to critical constraints'
        : 'Delivery plan generated and awaiting admin approval'
    );
  } catch (err) {
    return next(err);
  }
}

async function rejectDelivery(req, res, next) {
  try {
    const targetId = req.body.requestId || req.body.reliefRequestId;
    const reliefRequest = await findReliefRequest(targetId);
    if (!reliefRequest) {
      return sendError(res, 'Relief request not found.', 404);
    }

    const reason = req.body.reason || 'Rejected by administrator';
    reliefRequest.status = 'Rejected';
    if (reliefRequest.aiPlan) {
      reliefRequest.aiPlan = {
        ...reliefRequest.aiPlan,
        awaitingApproval: false,
        rejected: true,
        rejectionReason: reason,
        rejectedBy: req.user.email,
        rejectedAt: new Date().toISOString(),
      };
    }
    await reliefRequest.save();

    if (reliefRequest.aiPlan?.workflowRunId) {
      await WorkflowRun.updateOne(
        { workflowRunId: reliefRequest.aiPlan.workflowRunId },
        { $set: { status: 'failed', failureReason: `Rejected by admin: ${reason}` } }
      );
    }

    await AgentLog.create({
      agentName: 'CoordinatorAgent',
      workflowRunId: reliefRequest.aiPlan?.workflowRunId || null,
      task: 'admin.rejectDelivery',
      input: { requestId: reliefRequest.requestId, reason, by: req.user.email },
      output: { rejected: true },
      status: 'success',
      durationMs: 1,
      timestamp: new Date(),
    });

    return sendSuccess(res, { request: reliefRequest.toObject(), rejected: true }, 'Delivery plan rejected');
  } catch (err) {
    return next(err);
  }
}

async function approveDelivery(req, res, next) {
  try {
    if (req.body.approved === false) {
      return rejectDelivery(req, res, next);
    }

    const targetId = req.body.requestId || req.body.reliefRequestId;
    const reliefRequest = await findReliefRequest(targetId);
    if (!reliefRequest) {
      return sendError(res, 'Relief request not found.', 404);
    }

    const plan = reliefRequest.aiPlan;
    if (!plan) {
      return sendError(res, 'No generated delivery plan found for this request. Run coordinate-delivery first.', 422);
    }

    const delivery = await deliveryAgent.dispatchApprovedPlan({
      reliefRequest,
      plan,
      adminUser: req.user,
      workflowRunId: plan.workflowRunId || null,
    });

    if (plan.workflowRunId) {
      await WorkflowRun.updateOne(
        { workflowRunId: plan.workflowRunId },
        { $set: { status: 'approved' } }
      );
    }

    const updatedRequest = await ReliefRequest.findById(reliefRequest._id);
    return sendSuccess(
      res,
      { request: updatedRequest.toObject(), delivery },
      `Delivery ${delivery.deliveryId} approved and dispatched`
    );
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAgentStatus,
  getAgentLogs,
  analyzeEmergency,
  coordinateDelivery,
  approveDelivery,
  rejectDelivery,
};
