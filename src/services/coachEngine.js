export function buildCoachMessage({ goalPages, pagesToday, morningDone, eveningDone, streak }) {
  // قواعد بسيطة لكنها تعطي إحساس “مدرب”
  if (pagesToday === 0 && !morningDone && !eveningDone) {
    return `ابدأ بخطوة صغيرة الآن: صفحة واحدة أو ذكر واحد. المهم تثبيت اليوم.`;
  }

  if (pagesToday < goalPages) {
    const remaining = Math.max(0, goalPages - pagesToday);
    if (remaining === 1) return `باقي صفحة واحدة وتكمل هدفك اليوم. شدّ حيلك.`;
    return `ممتاز. باقي ${remaining} صفحات لتكمل هدف اليوم.`;
  }

  if (pagesToday >= goalPages && (!morningDone || !eveningDone)) {
    const missing = [];
    if (!morningDone) missing.push("أذكار الصباح");
    if (!eveningDone) missing.push("أذكار المساء");
    return `أتممت هدف القرآن. بقي ${missing.join(" و ")} لتكمل يومك بالكامل.`;
  }

  if (pagesToday >= goalPages && morningDone && eveningDone) {
    if (streak >= 7) return `رائع جداً. ستريك ${streak} أيام. حافظ على الثبات ولا ترفع الهدف كثيراً دفعة واحدة.`;
    return `يوم متكامل. ثبتّ العادة بشكل ممتاز.`;
  }

  return `استمر. ثباتك أهم من الكثرة.`;
}
