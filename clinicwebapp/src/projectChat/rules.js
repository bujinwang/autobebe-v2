// Shared by the browser and the Express boundary. This is a precaution, not de-identification.
function sensitive(text) {
  return /[^\s@]+@[^\s@]+|(?:\d[ .()-]*){9,}|\b(?:password|passcode|api[ _-]?key|token|secret|patient (?:name|id)|health card|date of birth|DOB|SIN)\s*(?:[:=#]|is\b)\s*\S|\b(?:sk-|bearer\s+)[\w-]{8,}|-----BEGIN .*PRIVATE KEY/i.test(text);
}

function referral(text) {
  if (/\b(?:active breach|under attack|being attacked|just got hacked|active incident|being hacked|currently breached)\b/i.test(text)) {
    return 'Use your incident response channel now. This chat is not monitored for emergencies. Bert can discuss follow-up work separately. Keep incident details out of the form.';
  }
  if (/\b(?:talk (?:to|with)|speak (?:to|with)|connect (?:me )?(?:to|with)|reach|call|email|contact|meet) (?:a |an |your |the )?(?:real |actual )?(?:bert|human|person|founder|consultant|someone|architect)\b|\b(?:call me|email me|call back|callback|human agent|live agent|real person|book (?:a )?(?:demo|call|meeting))\b|^(?:human|contact|person|bert)[.!? ]*$/i.test(text)) {
    return 'You can reach Bert directly or send a short project brief. You’ll get to review it before sending.';
  }
  if (/\b(?:quot(?:e|ation)s?|proposal|your (?:rates?|fees?|availability)|hourly rate|fixed price|pricing|how much (?:do you|does bert|would|will|for)|what (?:would|does|will) (?:that|this|it) cost|your price|earliest start|when can (?:you|bert)|sign (?:an? )?nda|guarantee|certify|are (?:we|you) compliant)\b/i.test(text)) {
    return 'Bert needs to confirm that personally. A useful brief includes the workflow, systems involved and any deadline. You can review the draft and ask him for a specific answer.';
  }
  return '';
}

module.exports = { sensitive, referral };
