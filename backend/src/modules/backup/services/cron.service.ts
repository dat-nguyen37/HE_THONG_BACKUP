/**
 * Cron Service
 * Parse và tính toán cron expression
 */

// Simple cron parser (5-field: minute hour day-of-month month day-of-week)
const CRON_PARTS = 5;

interface CronField {
  type: 'any' | 'specific' | 'range' | 'step' | 'list';
  values: number[];
}

function parseCronField(field: string, min: number, max: number): CronField {
  if (field === '*') {
    return { type: 'any', values: [] };
  }

  // Step: */n
  if (field.startsWith('*/')) {
    const step = parseInt(field.slice(2));
    if (isNaN(step) || step < 1) throw new Error(`Invalid step: ${field}`);
    const values: number[] = [];
    for (let i = min; i <= max; i += step) {
      values.push(i);
    }
    return { type: 'step', values };
  }

  // Range: n-m
  if (field.includes('-')) {
    const [start, end] = field.split('-').map(Number);
    if (isNaN(start) || isNaN(end) || start < min || end > max || start > end) {
      throw new Error(`Invalid range: ${field}`);
    }
    const values: number[] = [];
    for (let i = start; i <= end; i++) {
      values.push(i);
    }
    return { type: 'range', values };
  }

  // List: n,m,o
  if (field.includes(',')) {
    const values = field.split(',').map(Number);
    for (const v of values) {
      if (isNaN(v) || v < min || v > max) {
        throw new Error(`Invalid value in list: ${field}`);
      }
    }
    return { type: 'list', values };
  }

  // Specific: n
  const value = parseInt(field);
  if (isNaN(value) || value < min || value > max) {
    throw new Error(`Invalid value: ${field}`);
  }
  return { type: 'specific', values: [value] };
}

function fieldMatches(field: CronField, value: number): boolean {
  if (field.type === 'any') return true;
  return field.values.includes(value);
}

export function parseCronExpression(expression: string): {
  valid: boolean;
  error?: string;
  fields?: CronField[];
} {
  const parts = expression.trim().split(/\s+/);

  if (parts.length !== CRON_PARTS) {
    return { valid: false, error: `Cron expression must have ${CRON_PARTS} fields, got ${parts.length}` };
  }

  try {
    const fields = [
      parseCronField(parts[0], 0, 59),   // minute
      parseCronField(parts[1], 0, 23),   // hour
      parseCronField(parts[2], 1, 31),   // day of month
      parseCronField(parts[3], 1, 12),   // month
      parseCronField(parts[4], 0, 6),    // day of week
    ];
    return { valid: true, fields };
  } catch (error: any) {
    return { valid: false, error: error.message };
  }
}

export function getNextRunTime(cronExpression: string, from: Date = new Date()): Date | null {
  const parsed = parseCronExpression(cronExpression);
  if (!parsed.valid || !parsed.fields) return null;

  const next = new Date(from);
  next.setSeconds(0);
  next.setMilliseconds(0);

  // Add 1 minute to avoid matching current time
  next.setMinutes(next.getMinutes() + 1);

  // Search for next match (max 366 days)
  for (let i = 0; i < 525600; i++) {
    const [min, hour, dom, month, dow] = parsed.fields;

    if (
      fieldMatches(min, next.getMinutes()) &&
      fieldMatches(hour, next.getHours()) &&
      fieldMatches(dom, next.getDate()) &&
      fieldMatches(month, next.getMonth() + 1) &&
      fieldMatches(dow, next.getDay())
    ) {
      return next;
    }

    next.setMinutes(next.getMinutes() + 1);
  }

  return null;
}

export function matchesSchedule(cronExpression: string, date: Date): boolean {
  const parsed = parseCronExpression(cronExpression);
  if (!parsed.valid || !parsed.fields) return false;

  const [min, hour, dom, month, dow] = parsed.fields;

  return (
    fieldMatches(min, date.getMinutes()) &&
    fieldMatches(hour, date.getHours()) &&
    fieldMatches(dom, date.getDate()) &&
    fieldMatches(month, date.getMonth() + 1) &&
    fieldMatches(dow, date.getDay())
  );
}

export function describeCronExpression(expression: string): string {
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) return expression;

  const [min, hour, dom, month, dow] = parts;

  if (min === '0' && hour === '*' && dom === '*' && month === '*' && dow === '*') {
    return 'Every hour';
  }
  if (min === '0' && hour === '0' && dom === '*' && month === '*' && dow === '*') {
    return 'Every day at midnight';
  }
  if (min === '0' && hour === '2' && dom === '*' && month === '*' && dow === '*') {
    return 'Every day at 2:00 AM';
  }
  if (min === '0' && hour === '2' && dom === '*' && month === '*' && dow === '0') {
    return 'Every Sunday at 2:00 AM';
  }
  if (min === '0' && hour === '2' && dom === '1' && month === '*' && dow === '*') {
    return '1st of every month at 2:00 AM';
  }

  return expression;
}
