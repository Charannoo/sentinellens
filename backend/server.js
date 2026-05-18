require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'YOUR_GEMINI_KEY');
// Use gemini-2.5-flash-lite on v1 API (confirmed available)
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' }, { apiVersion: 'v1' });

// In-memory event store
let events = [];
let sseClients = [];

function broadcastEvent(event) {
  const data = JSON.stringify(event);
  sseClients.forEach(client => client.res.write(`data: ${data}\n\n`));
}

function addEvent(event) {
  events.unshift({ ...event, id: uuidv4(), timestamp: new Date().toISOString() });
  if (events.length > 200) events.pop();
  broadcastEvent(events[0]);
  return events[0];
}

// ── SSE Stream ──────────────────────────────────────────────────────────────
app.get('/api/stream', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.write('\n');
  const client = { id: uuidv4(), res };
  sseClients.push(client);
  req.on('close', () => {
    sseClients = sseClients.filter(c => c.id !== client.id);
  });
});

// ── Core Intercept Endpoint ──────────────────────────────────────────────────
app.post('/api/intercept', async (req, res) => {
  const { prompt, userId = 'user_' + Math.floor(Math.random() * 100), department = 'Engineering' } = req.body;
  if (!prompt) return res.status(400).json({ error: 'prompt required' });

  const startTs = Date.now();

  const systemPrompt = `You are SentinelLens, an enterprise AI security and intelligence system.
Analyze the following employee prompt for an enterprise data protection system.

Return a JSON object (no markdown, no code fences) with these exact fields:
{
  "riskScore": <integer 0-100>,
  "riskLevel": <"SAFE" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL">,
  "detectedEntities": [
    { "type": <"PII" | "FINANCIAL" | "IP" | "CREDENTIALS" | "CLIENT_DATA" | "NONE">, "value": <string>, "replacement": <string> }
  ],
  "sanitizedPrompt": <string - same prompt with sensitive values replaced by [PLACEHOLDER]>,
  "policyViolations": [<string>],
  "knowledgeGapCategory": <"CONTRACT_MGMT" | "HR_POLICY" | "FINANCE" | "LEGAL" | "TECH_SUPPORT" | "SALES" | "COMPLIANCE" | "NONE">,
  "knowledgeGapInsight": <string - what this reveals about employee training needs>,
  "recommendedAction": <"ALLOW" | "SANITIZE" | "BLOCK" | "ESCALATE">,
  "explanation": <string - one sentence explaining the decision>,
  "suggestedInternalResource": <string - suggest an internal wiki page or training course>
}

Employee Prompt: "${prompt.replace(/"/g, '\\"')}"`;

  try {
    const result = await model.generateContent(systemPrompt);
    const text = result.response.text().trim();
    let analysis;
    try {
      // Strip markdown code fences if present
      const cleaned = text.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
      analysis = JSON.parse(cleaned);
    } catch {
      analysis = {
        riskScore: 50,
        riskLevel: 'MEDIUM',
        detectedEntities: [],
        sanitizedPrompt: prompt,
        policyViolations: ['Analysis parse error'],
        knowledgeGapCategory: 'NONE',
        knowledgeGapInsight: 'Could not fully analyze',
        recommendedAction: 'SANITIZE',
        explanation: 'Gemini returned unstructured response; defaulting to sanitize.',
        suggestedInternalResource: 'IT Help Desk',
      };
    }

    const latencyMs = Date.now() - startTs;
    const event = addEvent({
      type: 'INTERCEPT',
      userId,
      department,
      originalPrompt: prompt,
      analysis,
      latencyMs,
    });

    res.json({ success: true, event });
  } catch (err) {
    console.error('Gemini error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── Policy Studio: NL → Policy Rule ─────────────────────────────────────────
app.post('/api/policy/generate', async (req, res) => {
  const { description } = req.body;
  if (!description) return res.status(400).json({ error: 'description required' });

  const prompt = `You are an enterprise security policy engine. Convert this natural language description into a structured security policy rule as JSON (no markdown):
{
  "name": <string>,
  "description": <string>,
  "triggers": [<string>],
  "action": <"ALLOW" | "SANITIZE" | "BLOCK" | "ESCALATE">,
  "severity": <"LOW" | "MEDIUM" | "HIGH" | "CRITICAL">,
  "notifyRoles": [<"CISO" | "HR" | "LEGAL" | "MANAGER">],
  "yamlRule": <string - a YAML-formatted firewall rule snippet>
}

Policy Description: "${description.replace(/"/g, '\\"')}"`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim().replace(/^```json\n?/, '').replace(/\n?```$/, '').replace(/^```\n?/, '').trim();
    const policy = JSON.parse(text);
    const event = addEvent({ type: 'POLICY_CREATED', policy, description });
    res.json({ success: true, policy, event });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Events Feed ──────────────────────────────────────────────────────────────
app.get('/api/events', (req, res) => {
  res.json({ events: events.slice(0, 50) });
});

// ── Analytics ────────────────────────────────────────────────────────────────
app.get('/api/analytics', (req, res) => {
  const interceptEvents = events.filter(e => e.type === 'INTERCEPT');
  const riskDist = { SAFE: 0, LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
  const actionDist = { ALLOW: 0, SANITIZE: 0, BLOCK: 0, ESCALATE: 0 };
  const gapDist = {};
  const deptDist = {};

  interceptEvents.forEach(e => {
    const rl = e.analysis?.riskLevel;
    if (rl && riskDist[rl] !== undefined) riskDist[rl]++;
    const act = e.analysis?.recommendedAction;
    if (act && actionDist[act] !== undefined) actionDist[act]++;
    const gap = e.analysis?.knowledgeGapCategory;
    if (gap && gap !== 'NONE') gapDist[gap] = (gapDist[gap] || 0) + 1;
    const dept = e.department || 'Unknown';
    deptDist[dept] = (deptDist[dept] || 0) + 1;
  });

  const avgRisk = interceptEvents.length
    ? Math.round(interceptEvents.reduce((s, e) => s + (e.analysis?.riskScore || 0), 0) / interceptEvents.length)
    : 0;

  res.json({
    totalInterceptions: interceptEvents.length,
    avgRiskScore: avgRisk,
    riskDistribution: riskDist,
    actionDistribution: actionDist,
    knowledgeGaps: gapDist,
    departmentActivity: deptDist,
  });
});

// ── Health ────────────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'ok', version: '1.0.0' }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`[SentinelLens Backend] Running on http://localhost:${PORT}`));
