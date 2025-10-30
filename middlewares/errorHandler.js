// Error Handler
export const errorHandler = (err, req, res, next) => {
  
  const statusCode = (typeof err.cause === 'number' && err.cause >= 100 && err.cause < 600) 
    ? err.cause 
    : 500;

  // 2. تسجيل الخطأ الكامل في الكونسول دائماً لتراه أنت كمطور
  // هذه هي أهم خطوة لتصحيح الأخطاء
  console.error({
    message: err.message,
    cause: statusCode,
    stack: err.stack,
  });

  // 3. إرسال استجابة مفصلة دائماً للمساعدة في تصحيح الأخطاء
  // ملاحظة: عند رفع المشروع على سيرفر حقيقي، من الأفضل إخفاء الـ "stack" من هنا لأسباب أمنية
  res.status(statusCode).json({
    message: err.message || "Internal Server Error",
    stack: err.stack, // الـ stack يساعدك في معرفة مكان الخطأ بالضبط
  });
};
// Error Handler