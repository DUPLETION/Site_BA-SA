import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { module01Content } from "./module-01";
import { module02Content } from "./module-02";
import { module03Content } from "./module-03";
import { module04Content } from "./module-04";
import { module05Content } from "./module-05";
import { module06Content } from "./module-06";
import { module07Content } from "./module-07";
import { module08Content } from "./module-08";
import { module09Content } from "./module-09";
import { module10Content } from "./module-10";
import { module11Content } from "./module-11";
import { module12Content } from "./module-12";

const baseLectureContent: Record<string, string> = {
  ...module01Content,
  ...module02Content,
  ...module03Content,
  ...module04Content,
  ...module05Content,
  ...module06Content,
  ...module07Content,
  ...module08Content,
  ...module09Content,
  ...module10Content,
  ...module11Content,
  ...module12Content,
};

// Additional advanced theory lives in prisma/content/expanded/*.md and is
// inserted before the "Практическое задание" section of each lecture.
const extraFiles: Record<string, string> = {
  "Кто такие BA и SA": "01-ba-sa.md",
  "Жизненный цикл разработки ПО": "02-sdlc.md",
  "Виды требований и их качество": "03-requirements.md",
  "User Stories и критерии приёмки": "04-user-stories.md",
  "BPMN: моделирование процессов": "05-bpmn.md",
  "UML: диаграммы для анализа": "06-uml.md",
  "REST и JSON Schema": "07-api.md",
  "ER-моделирование и нормализация": "08-data.md",
  "SRS и документация требований": "09-srs.md",
  "Коммуникация со стейкхолдерами": "10-stakeholders.md",
  "Стратегический анализ и ценность": "11-strategy.md",
  "Моделирование и оптимизация процессов": "12-processes.md",
  "Кейс: анализ падения конверсии": "13-conversion.md",
  "Артефакты аналитика: от идеи до релиза": "14-artifacts.md",
  "Тест-дизайн и тест-кейсы": "15-test-design.md",
  "Приёмка, UAT и качество релиза": "16-uat.md",
  "Интеграции систем: синхронные и асинхронные": "17-integrations.md",
  "Архитектура ПО и нефункциональные требования": "18-architecture.md",
  "Agile, Scrum и Kanban для BA/SA": "19-agile.md",
  "Продуктовая аналитика и метрики": "20-product-analytics.md",
  "Портфолио и тестовые задания аналитика": "21-portfolio.md",
  "Собеседование BA/SA: вопросы и разбор": "22-interview.md",
};

const expandedDir = join(process.cwd(), "prisma", "content", "expanded");

function withExpandedTheory(title: string, content: string): string {
  const file = extraFiles[title];
  if (!file) return content;
  const fullPath = join(expandedDir, file);
  if (!existsSync(fullPath)) return content;
  const extra = readFileSync(fullPath, "utf8").trim();
  if (!extra) return content;

  const practiceMarker = "\n## Практическое задание";
  const practiceIndex = content.indexOf(practiceMarker);
  if (practiceIndex !== -1) {
    return content.slice(0, practiceIndex) + "\n\n" + extra + "\n" + content.slice(practiceIndex);
  }

  const selfCheckMarker = "\n## Самопроверка";
  const selfCheckIndex = content.indexOf(selfCheckMarker);
  if (selfCheckIndex !== -1) {
    return content.slice(0, selfCheckIndex) + "\n\n" + extra + "\n" + content.slice(selfCheckIndex);
  }

  return content + "\n\n" + extra;
}

// Full lecture theory keyed by lesson title.
export const lectureContent: Record<string, string> = Object.fromEntries(
  Object.entries(baseLectureContent).map(([title, content]) => [
    title,
    withExpandedTheory(title, content),
  ]),
);
