const { callGroq, hasGroqKey } = require('./groq');

// Deterministic fallback blocklist for instant abuse/hate/harassment filtering
const ABUSIVE_PATTERNS = [
  /\bfuck(ing|er|ed|off)?\b/i,
  /\bshit(ty|head)?\b/i,
  /\bbitch(es)?\b/i,
  /\basshole\b/i,
  /\bbastard\b/i,
  /\bmotherfucker\b/i,
  /\bslut\b/i,
  /\bwhore\b/i,
  /\bcunt\b/i,
  /\bkill\s+yourself\b/i,
  /\bkys\b/i,
  /\bgo\s+die\b/i,
  /\bretard(ed)?\b/i,
  /\bfaggot\b/i,
  /\bnigger\b/i,
  /\bchutiya\b/i,
  /\bmadarchod\b/i,
  /\bbhenchod\b/i,
];

function checkDeterministicBlocklist(text) {
  for (const pattern of ABUSIVE_PATTERNS) {
    if (pattern.test(text)) {
      return { allowed: false, reason: 'Message contains abusive or offensive language' };
    }
  }
  return { allowed: true };
}

async function moderateChatMessage(text) {
  const localCheck = checkDeterministicBlocklist(text);
  if (!localCheck.allowed) {
    return localCheck;
  }

  if (!hasGroqKey()) {
    return { allowed: true };
  }

  const aiReply = await callGroq({
    systemPrompt:
      'You are a strict cricket fan-chat content moderator. Classify the message for hate speech, profanity, harassment, slurs, or threats. Reply ONLY with valid JSON: {"abusive": true} or {"abusive": false}.',
    userPrompt: JSON.stringify({ text }),
    maxTokens: 32,
    temperature: 0,
    timeoutMs: 3000,
  });

  if (aiReply) {
    try {
      const parsed = JSON.parse(aiReply);
      if (parsed && parsed.abusive === true) {
        return { allowed: false, reason: 'Message flagged by AI moderation' };
      }
    } catch {
      if (/"abusive"\s*:\s*true/i.test(aiReply)) {
        return { allowed: false, reason: 'Message flagged by AI moderation' };
      }
    }
  }

  return { allowed: true };
}

module.exports = {
  moderateChatMessage,
  checkDeterministicBlocklist,
};
