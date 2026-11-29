export function renderTemplate(
  template: string,
  name: string,
  fallback: string
): string {
  const displayName = name.trim() || fallback.trim() || 'there';
  return template.replace(/\{\{name\}\}/g, displayName);
}
