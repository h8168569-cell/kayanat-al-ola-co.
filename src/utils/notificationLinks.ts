import { Language, TaskPriority } from '../types';

export function normalizeWhatsappDigits(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  let digits = trimmed.replace(/\D/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.length < 7 || digits.length > 15) {
    return '';
  }
  return digits;
}

export function isValidEmailAddress(raw: string): boolean {
  const clean = raw.trim();
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(clean) && clean.length <= 200;
}

export function buildTaskNotificationMessage(params: {
  lang: Language;
  taskCode: string;
  taskTitle: string;
  projectCode: string;
  priority: TaskPriority;
  dueDate: string;
  assigneeName: string;
  assignedByName: string;
  appUrl?: string;
}): { subject: string; body: string } {
  const {
    lang,
    taskCode,
    taskTitle,
    projectCode,
    priority,
    dueDate,
    assigneeName,
    assignedByName,
    appUrl,
  } = params;

  const cleanUrl =
    appUrl && /^https?:\/\//i.test(appUrl.trim()) ? appUrl.trim() : '';

  if (lang === 'ar') {
    const priorityAr =
      priority === 'high' ? 'عالية' : priority === 'low' ? 'منخفضة' : 'متوسطة';
    const subject = `[كيانات الأولى] تم إسناد مهمة جديدة: ${taskCode} — ${taskTitle}`;
    const lines = [
      `السلام عليكم ${assigneeName}،`,
      ``,
      `تم إسناد مهمة هندسية جديدة لك في منصة كيانات الأولى للمشاريع:`,
      `• رمز المهمة: ${taskCode}`,
      `• العنوان: ${taskTitle}`,
      `• المشروع: ${projectCode}`,
      `• الأولوية: ${priorityAr}`,
      `• تاريخ الاستحقاق: ${dueDate}`,
      `• أُسندت بواسطة: ${assignedByName}`,
      ...(cleanUrl ? ['', `رابط المنصة: ${cleanUrl}`] : []),
    ];
    return { subject, body: lines.join('\n') };
  }

  const priorityEn =
    priority === 'high' ? 'High' : priority === 'low' ? 'Low' : 'Medium';
  const subject = `[Kayanat Al Ola Co.] New Task Assigned: ${taskCode} — ${taskTitle}`;
  const lines = [
    `Hello ${assigneeName},`,
    ``,
    `A new task has been assigned to you in Kayanat Al Ola PMS:`,
    `• Task Code: ${taskCode}`,
    `• Title: ${taskTitle}`,
    `• Project: ${projectCode}`,
    `• Priority: ${priorityEn}`,
    `• Due Date: ${dueDate}`,
    `• Assigned By: ${assignedByName}`,
    ...(cleanUrl ? ['', `Open Workspace: ${cleanUrl}`] : []),
  ];
  return { subject, body: lines.join('\n') };
}

export function buildWhatsappDispatchUrl(
  whatsappNumber: string,
  messageText: string
): string | null {
  const digits = normalizeWhatsappDigits(whatsappNumber);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(messageText)}`;
}


