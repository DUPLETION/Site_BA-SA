import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { lectureContent } from "./content";

const prisma = new PrismaClient();

// SQLite has no native enums, so allowed lesson types are validated here.
const lessonTypeSchema = z.enum(["lecture", "test", "exercise"]);
type LessonType = z.infer<typeof lessonTypeSchema>;

type LessonSeed = {
  title: string;
  type: LessonType;
  order: number;
  durationMin?: number;
  content: string;
  payload?: string;
};

type ModuleSeed = {
  title: string;
  description: string;
  order: number;
  lessons: LessonSeed[];
};

/* -------------------------------------------------------------------------- */
/*  Quiz payloads                                                              */
/* -------------------------------------------------------------------------- */

const basicsQuizPayload = JSON.stringify({
  kind: "quiz",
  passPercent: 70,
  questions: [
    {
      id: "q1",
      text: "На чём фокусируется бизнес-аналитик (BA)?",
      options: [
        { id: "a", text: "На ценности для бизнеса и потребностях заинтересованных сторон" },
        { id: "b", text: "Только на написании кода" },
        { id: "c", text: "На конфигурации серверов" },
      ],
      correctOptionIds: ["a"],
      explanation:
        "BA выявляет потребности бизнеса и помогает команде выбрать решение, которое принесёт ценность.",
    },
    {
      id: "q2",
      text: "Какие артефакты обычно создаёт системный аналитик? (несколько вариантов)",
      options: [
        { id: "a", text: "SRS / ТЗ" },
        { id: "b", text: "Диаграммы UML/BPMN" },
        { id: "c", text: "Описание API-контрактов" },
        { id: "d", text: "Маркетинговый бюджет" },
      ],
      correctOptionIds: ["a", "b", "c"],
      multiple: true,
      explanation:
        "SA формализует требования и модели для команды разработки: документацию, схемы и контракты интерфейсов.",
    },
    {
      id: "q3",
      text: "Какой вопрос типично задаёт BA перед началом работы?",
      options: [
        { id: "a", text: "Какую ценность получит бизнес?" },
        { id: "b", text: "Какой фреймворк использовать?" },
        { id: "c", text: "Сколько памяти займёт сервис?" },
      ],
      correctOptionIds: ["a"],
      explanation:
        "Сначала определяется цель и измеримая ценность, а затем обсуждаются технические детали.",
    },
  ],
});

const requirementsQuizPayload = JSON.stringify({
  kind: "quiz",
  passPercent: 70,
  questions: [
    {
      id: "q1",
      text: "К какому типу относится требование «система должна отправлять email после регистрации»?",
      options: [
        { id: "a", text: "Функциональное" },
        { id: "b", text: "Нефункциональное" },
        { id: "c", text: "Ограничение платформы" },
      ],
      correctOptionIds: ["a"],
      explanation: "Функциональные требования описывают, что система должна делать.",
    },
    {
      id: "q2",
      text: "Что означает буква S в аббревиатуре INVEST для User Story?",
      options: [
        { id: "a", text: "Small — достаточно маленькая" },
        { id: "b", text: "Simple — простая" },
        { id: "c", text: "Secure — безопасная" },
      ],
      correctOptionIds: ["a"],
      explanation:
        "INVEST: Independent, Negotiable, Valuable, Estimable, Small, Testable. История должна помещаться в один спринт.",
    },
    {
      id: "q3",
      text: "Какой формат записи критерия приёмки используют чаще всего?",
      options: [
        { id: "a", text: "Given / When / Then" },
        { id: "b", text: "Input / Output / Error" },
        { id: "c", text: "Start / Stop / Pause" },
      ],
      correctOptionIds: ["a"],
      explanation:
        "Given задаёт контекст, When описывает действие, Then фиксирует ожидаемый результат.",
    },
    {
      id: "q4",
      text: "Какой стандарт используется для визуализации бизнес-процессов?",
      options: [
        { id: "a", text: "BPMN" },
        { id: "b", text: "SWOT" },
        { id: "c", text: "PEST" },
        { id: "d", text: "Диаграмма Ганта" },
      ],
      correctOptionIds: ["a"],
      explanation:
        "BPMN (Business Process Model and Notation) — стандарт нотации для описания бизнес-процессов.",
    },
  ],
});

const modelingQuizPayload = JSON.stringify({
  kind: "quiz",
  passPercent: 70,
  questions: [
    {
      id: "q1",
      text: "Какой элемент BPMN изображается ромбом?",
      options: [
        { id: "a", text: "Шлюз (ветвление)" },
        { id: "b", text: "Событие" },
        { id: "c", text: "Задача" },
      ],
      correctOptionIds: ["a"],
      explanation: "Ромб в BPMN — шлюз, который управляет ветвлением и объединением потоков.",
    },
    {
      id: "q2",
      text: "Какая UML-диаграмма лучше всего показывает порядок обмена сообщениями между объектами?",
      options: [
        { id: "a", text: "Диаграмма последовательности" },
        { id: "b", text: "Диаграмма классов" },
        { id: "c", text: "Карта вариантов использования" },
      ],
      correctOptionIds: ["a"],
      explanation:
        "Диаграмма последовательности показывает сообщения во времени между участниками сценария.",
    },
    {
      id: "q3",
      text: "С чего обычно начинают моделирование предметной области?",
      options: [
        { id: "a", text: "С вариантов использования и ключевых сценариев" },
        { id: "b", text: "С диаграммы развёртывания" },
        { id: "c", text: "С схемы базы данных" },
      ],
      correctOptionIds: ["a"],
      explanation: "Сначала фиксируют, кто и зачем использует систему, затем уточняют структуру.",
    },
  ],
});

const apiQuizPayload = JSON.stringify({
  kind: "quiz",
  passPercent: 70,
  questions: [
    {
      id: "q1",
      text: "Какой HTTP-метод в REST обычно используют для создания ресурса?",
      options: [
        { id: "a", text: "POST" },
        { id: "b", text: "GET" },
        { id: "c", text: "DELETE" },
      ],
      correctOptionIds: ["a"],
      explanation: "POST создаёт новый ресурс; GET читает, DELETE удаляет.",
    },
    {
      id: "q2",
      text: "Что описывает JSON Schema?",
      options: [
        { id: "a", text: "Структуру и ограничения JSON-документа" },
        { id: "b", text: "Порядок HTTP-запросов" },
        { id: "c", text: "Дизайн пользовательского интерфейса" },
      ],
      correctOptionIds: ["a"],
      explanation:
        "JSON Schema задаёт типы, обязательные поля, форматы и перечисления для валидации JSON.",
    },
    {
      id: "q3",
      text: "Какой статус-код корректнее вернуть при успешном создании ресурса?",
      options: [
        { id: "a", text: "201 Created" },
        { id: "b", text: "200 OK" },
        { id: "c", text: "404 Not Found" },
      ],
      correctOptionIds: ["a"],
      explanation: "201 Created означает, что запрос успешен и создан новый ресурс.",
    },
  ],
});

const sqlQuizPayload = JSON.stringify({
  kind: "quiz",
  passPercent: 70,
  questions: [
    {
      id: "q1",
      text: "Какой тип связи между Заказом и Клиентом, если у клиента много заказов?",
      options: [
        { id: "a", text: "1:N" },
        { id: "b", text: "1:1" },
        { id: "c", text: "M:N" },
      ],
      correctOptionIds: ["a"],
      explanation: "Один клиент имеет много заказов, каждый заказ относится к одному клиенту — связь 1:N.",
    },
    {
      id: "q2",
      text: "Для чего нужна третья нормальная форма (3НФ)?",
      options: [
        { id: "a", text: "Чтобы убрать транзитивные зависимости от ключа" },
        { id: "b", text: "Чтобы добавить дублирующие поля для скорости" },
        { id: "c", text: "Чтобы удалить первичный ключ" },
      ],
      correctOptionIds: ["a"],
      explanation:
        "3НФ требует, чтобы неключевые атрибуты зависели только от ключа, а друг от друга.",
    },
    {
      id: "q3",
      text: "Какой запрос вернёт заказы вместе с данными клиентов, даже если у заказа нет клиента?",
      options: [
        { id: "a", text: "LEFT JOIN" },
        { id: "b", text: "INNER JOIN" },
        { id: "c", text: "CROSS JOIN" },
      ],
      correctOptionIds: ["a"],
      explanation:
        "LEFT JOIN сохраняет все строки левой таблицы, подставляя NULL для незаполненных совпадений.",
    },
  ],
});

const docsQuizPayload = JSON.stringify({
  kind: "quiz",
  passPercent: 70,
  questions: [
    {
      id: "q1",
      text: "Что должно быть в разделе «Функциональные требования» SRS?",
      options: [
        { id: "a", text: "Действия, которые система выполняет" },
        { id: "b", text: "Только логотип компании" },
        { id: "c", text: "План отпусков команды" },
      ],
      correctOptionIds: ["a"],
      explanation: "Функциональные требования описывают поведение системы и её реакции на события.",
    },
    {
      id: "q2",
      text: "Зачем в SRS вести историю изменений?",
      options: [
        { id: "a", text: "Чтобы понимать, когда и почему изменилось требование" },
        { id: "b", text: "Чтобы увеличить объём документа" },
        { id: "c", text: "Чтобы скрыть авторство" },
      ],
      correctOptionIds: ["a"],
      explanation: "История изменений обеспечивает прослеживаемость решений и согласований.",
    },
    {
      id: "q3",
      text: "Какой инструмент лучше всего подходит для быстрой проверки идеи интерфейса?",
      options: [
        { id: "a", text: "Прототип" },
        { id: "b", text: "Схема базы данных" },
        { id: "c", text: "Отчёт о нагрузке" },
      ],
      correctOptionIds: ["a"],
      explanation: "Прототип позволяет стейкхолдерам увидеть решение и дать отзыв до реализации.",
    },
  ],
});

const testingQuizPayload = JSON.stringify({
  kind: "quiz",
  passPercent: 70,
  questions: [
    {
      id: "q1",
      text: "Какой уровень тестирования проверяет систему целиком?",
      options: [
        { id: "a", text: "Модульное" },
        { id: "b", text: "Интеграционное" },
        { id: "c", text: "Системное" },
        { id: "d", text: "Приёмочное" },
      ],
      correctOptionIds: ["c"],
      explanation:
        "Системное тестирование проверяет систему целиком; приёмочное — соответствие бизнес-требованиям.",
    },
    {
      id: "q2",
      text: "Какая техника тест-дизайна проверяет значения на границах допустимого диапазона?",
      options: [
        { id: "a", text: "Классы эквивалентности" },
        { id: "b", text: "Анализ граничных значений" },
        { id: "c", text: "Попарное тестирование" },
      ],
      correctOptionIds: ["b"],
      explanation: "Граничные значения проверяют края диапазона и соседние значения, где чаще всего возникают ошибки.",
    },
    {
      id: "q3",
      text: "Что означает smoke-тестирование?",
      options: [
        { id: "a", text: "Быстрая проверка ключевых функций после сборки" },
        { id: "b", text: "Проверка производительности под нагрузкой" },
        { id: "c", text: "Проверка требований безопасности" },
      ],
      correctOptionIds: ["a"],
      explanation: "Smoke-тест отвечает на вопрос, можно ли запускать дальнейшее тестирование сборки.",
    },
    {
      id: "q4",
      text: "Что такое UAT?",
      options: [
        { id: "a", text: "Пользовательское приёмочное тестирование" },
        { id: "b", text: "Модульное тестирование" },
        { id: "c", text: "Нагрузочное тестирование" },
      ],
      correctOptionIds: ["a"],
      explanation: "UAT (User Acceptance Testing) — проверка решения реальными пользователями или представителями бизнеса.",
    },
    {
      id: "q5",
      text: "Чем severity отличается от priority?",
      options: [
        { id: "a", text: "Severity — техническая серьёзность дефекта, priority — срочность исправления" },
        { id: "b", text: "Это синонимы" },
        { id: "c", text: "Severity — приоритет бизнеса, priority — сложность кода" },
      ],
      correctOptionIds: ["a"],
      explanation: "Severity описывает влияние дефекта на систему, priority — насколько срочно его нужно исправить.",
    },
    {
      id: "q6",
      text: "Что проверяет регрессионное тестирование?",
      options: [
        { id: "a", text: "Что новые изменения не сломали существующую функциональность" },
        { id: "b", text: "Только новую функциональность" },
        { id: "c", text: "Актуальность документации" },
      ],
      correctOptionIds: ["a"],
      explanation: "Регрессия убеждается, что ранее работавшие функции продолжают работать после изменений.",
    },
  ],
});

const integrationQuizPayload = JSON.stringify({
  kind: "quiz",
  passPercent: 70,
  questions: [
    {
      id: "q1",
      text: "Какая интеграция является асинхронной?",
      options: [
        { id: "a", text: "HTTP-запрос с ожиданием ответа" },
        { id: "b", text: "Передача события через очередь сообщений" },
        { id: "c", text: "Синхронный SOAP-вызов" },
      ],
      correctOptionIds: ["b"],
      explanation: "При асинхронной интеграции отправитель не ждёт немедленного ответа, а передаёт сообщение или событие.",
    },
    {
      id: "q2",
      text: "Зачем нужен Idempotency-Key?",
      options: [
        { id: "a", text: "Чтобы повторный запрос не создал дубликат" },
        { id: "b", text: "Чтобы зашифровать трафик" },
        { id: "c", text: "Чтобы ускорить работу базы данных" },
      ],
      correctOptionIds: ["a"],
      explanation: "Ключ идемпотентности позволяет серверу вернуть тот же результат при повторной отправке запроса.",
    },
    {
      id: "q3",
      text: "Что такое DLQ?",
      options: [
        { id: "a", text: "Очередь для сообщений, которые не удалось обработать" },
        { id: "b", text: "Тип базы данных" },
        { id: "c", text: "Протокол аутентификации" },
      ],
      correctOptionIds: ["a"],
      explanation: "DLQ (Dead Letter Queue) хранит проблемные сообщения после нескольких неудачных попыток обработки.",
    },
    {
      id: "q4",
      text: "Что означает RTO?",
      options: [
        { id: "a", text: "Допустимое время восстановления после сбоя" },
        { id: "b", text: "Допустимую потерю данных по времени" },
        { id: "c", text: "Время ответа API" },
      ],
      correctOptionIds: ["a"],
      explanation: "RTO (Recovery Time Objective) — максимально допустимое время восстановления сервиса.",
    },
    {
      id: "q5",
      text: "Что из перечисленного является аутентификацией, а не авторизацией?",
      options: [
        { id: "a", text: "Проверка логина и пароля" },
        { id: "b", text: "Проверка прав роли на удаление заказа" },
        { id: "c", text: "Назначение роли пользователю" },
      ],
      correctOptionIds: ["a"],
      explanation: "Аутентификация отвечает на вопрос «кто ты?», авторизация — «что тебе можно?».",
    },
    {
      id: "q6",
      text: "Сколько примерно минут недоступности в месяц допускает доступность 99,9%?",
      options: [
        { id: "a", text: "Около 43 минут" },
        { id: "b", text: "Около 7 часов" },
        { id: "c", text: "Около 5 минут" },
      ],
      correctOptionIds: ["a"],
      explanation: "99,9% в месяц — это около 43 минут недоступности; 99,99% — около 4–5 минут.",
    },
  ],
});

const agileQuizPayload = JSON.stringify({
  kind: "quiz",
  passPercent: 70,
  questions: [
    {
      id: "q1",
      text: "Кто в Scrum отвечает за приоритеты и ценность Product Backlog?",
      options: [
        { id: "a", text: "Scrum Master" },
        { id: "b", text: "Product Owner" },
        { id: "c", text: "Команда разработки" },
      ],
      correctOptionIds: ["b"],
      explanation: "Product Owner — владелец продукта, который упорядочивает backlog и максимизирует ценность.",
    },
    {
      id: "q2",
      text: "Что такое velocity в Scrum?",
      options: [
        { id: "a", text: "Среднее количество story points, завершаемых командой за спринт" },
        { id: "b", text: "Скорость интернета" },
        { id: "c", text: "Количество найденных дефектов" },
      ],
      correctOptionIds: ["a"],
      explanation: "Velocity — метрика скорости команды, используемая для прогнозирования объёма работ.",
    },
    {
      id: "q3",
      text: "Что ограничивает WIP-лимит в Kanban?",
      options: [
        { id: "a", text: "Количество задач в работе одновременно" },
        { id: "b", text: "Количество участников команды" },
        { id: "c", text: "Длину спринта" },
      ],
      correctOptionIds: ["a"],
      explanation: "WIP-лимит ограничивает незавершённую работу на этапе, чтобы задачи быстрее доходили до готовности.",
    },
    {
      id: "q4",
      text: "Что означают буквы AARRR?",
      options: [
        { id: "a", text: "Acquisition, Activation, Retention, Revenue, Referral" },
        { id: "b", text: "Analysis, Audit, Report, Review, Release" },
        { id: "c", text: "Agile, API, REST, Requirements, Roadmap" },
      ],
      correctOptionIds: ["a"],
      explanation: "AARRR — модель жизненного цикла пользователя: привлечение, активация, удержание, доход, рекомендации.",
    },
    {
      id: "q5",
      text: "Что такое p-value в A/B-тесте?",
      options: [
        { id: "a", text: "Вероятность получить наблюдаемую разницу, если нулевая гипотеза верна" },
        { id: "b", text: "Размер выборки" },
        { id: "c", text: "Конверсия тестовой группы" },
      ],
      correctOptionIds: ["a"],
      explanation: "Чем меньше p-value, тем меньше оснований считать разницу случайной; обычно сравнивают с α = 0,05.",
    },
    {
      id: "q6",
      text: "Что такое когорта?",
      options: [
        { id: "a", text: "Группа пользователей, объединённая общим признаком, например датой регистрации" },
        { id: "b", text: "Список товаров в каталоге" },
        { id: "c", text: "Отдел компании" },
      ],
      correctOptionIds: ["a"],
      explanation: "Когортный анализ позволяет сравнивать поведение групп пользователей с течением времени.",
    },
    {
      id: "q7",
      text: "Что такое North Star Metric?",
      options: [
        { id: "a", text: "Главная метрика продукта, отражающая ценность для пользователя" },
        { id: "b", text: "Количество сотрудников в компании" },
        { id: "c", text: "Метрика загрузки сервера" },
      ],
      correctOptionIds: ["a"],
      explanation: "North Star Metric связывает ценность для пользователя и рост бизнеса и раскладывается на дерево метрик.",
    },
  ],
});

const careerQuizPayload = JSON.stringify({
  kind: "quiz",
  passPercent: 70,
  questions: [
    {
      id: "q1",
      text: "Что означает STAR в контексте собеседования?",
      options: [
        { id: "a", text: "Situation, Task, Action, Result — структура ответа на поведенческий вопрос" },
        { id: "b", text: "Метод оценки задач" },
        { id: "c", text: "Нотация моделирования процессов" },
      ],
      correctOptionIds: ["a"],
      explanation: "STAR помогает структурировать рассказ о реальной ситуации: контекст, задача, действия и результат.",
    },
    {
      id: "q2",
      text: "Что делать, если в тестовом задании не хватает данных?",
      options: [
        { id: "a", text: "Зафиксировать допущения и при возможности задать уточняющие вопросы" },
        { id: "b", text: "Молча придумать данные и не указывать это" },
        { id: "c", text: "Отказаться от выполнения задания" },
      ],
      correctOptionIds: ["a"],
      explanation: "Явные допущения и уточняющие вопросы показывают зрелость аналитика.",
    },
    {
      id: "q3",
      text: "Какой вопрос уместно задать работодателю на собеседовании?",
      options: [
        { id: "a", text: "Какие процессы и метрики успеха у команды?" },
        { id: "b", text: "Сколько длится обеденный перерыв?" },
        { id: "c", text: "Правда ли, что все сотрудники плохие?" },
      ],
      correctOptionIds: ["a"],
      explanation: "Вопросы о процессах, роли, инструментах и критериях успеха показывают зрелость и интерес.",
    },
    {
      id: "q4",
      text: "Какая сертификация относится к бизнес-анализу?",
      options: [
        { id: "a", text: "CBAP (IIBA)" },
        { id: "b", text: "AWS Solutions Architect" },
        { id: "c", text: "Cisco CCNA" },
      ],
      correctOptionIds: ["a"],
      explanation: "CBAP — сертификация IIBA для опытных бизнес-аналитиков; также существуют ECBA, CCBA, PMI-PBA.",
    },
    {
      id: "q5",
      text: "Сколько сильных кейсов оптимально показывать в портфолио аналитика?",
      options: [
        { id: "a", text: "3–5 глубоких кейсов" },
        { id: "b", text: "20–30 поверхностных файлов" },
        { id: "c", text: "Достаточно одного абзаца текста" },
      ],
      correctOptionIds: ["a"],
      explanation: "Лучше несколько связных кейсов с артефактами и обоснованием решений, чем много разрозненных документов.",
    },
  ],
});

const finalExamPayload = JSON.stringify({
  kind: "quiz",
  passPercent: 70,
  questions: [
    {
      id: "q1",
      text: "Что описывает SRS?",
      options: [
        { id: "a", text: "Спецификацию требований к программному обеспечению" },
        { id: "b", text: "Стратегию маркетинга" },
        { id: "c", text: "Схему развёртывания серверов" },
      ],
      correctOptionIds: ["a"],
      explanation: "SRS фиксирует функциональные и нефункциональные требования, ограничения и критерии приёмки.",
    },
    {
      id: "q2",
      text: "Какой элемент BPMN изображается ромбом?",
      options: [
        { id: "a", text: "Шлюз" },
        { id: "b", text: "Событие" },
        { id: "c", text: "Задача" },
      ],
      correctOptionIds: ["a"],
      explanation: "Ромб в BPMN — шлюз, который разветвляет или объединяет потоки.",
    },
    {
      id: "q3",
      text: "Какой статус-код корректнее вернуть при успешном создании ресурса?",
      options: [
        { id: "a", text: "201 Created" },
        { id: "b", text: "404 Not Found" },
        { id: "c", text: "500 Internal Server Error" },
      ],
      correctOptionIds: ["a"],
      explanation: "201 Created означает, что запрос успешен и создан новый ресурс.",
    },
    {
      id: "q4",
      text: "Какой запрос вернёт заказы вместе с данными клиентов, даже если у заказа нет клиента?",
      options: [
        { id: "a", text: "LEFT JOIN" },
        { id: "b", text: "INNER JOIN" },
        { id: "c", text: "CROSS JOIN" },
      ],
      correctOptionIds: ["a"],
      explanation: "LEFT JOIN сохраняет все строки левой таблицы и подставляет NULL при отсутствии совпадений.",
    },
    {
      id: "q5",
      text: "Что требует третья нормальная форма (3НФ)?",
      options: [
        { id: "a", text: "Отсутствие транзитивных зависимостей неключевых атрибутов" },
        { id: "b", text: "Дублирование данных для скорости" },
        { id: "c", text: "Удаление первичного ключа" },
      ],
      correctOptionIds: ["a"],
      explanation: "3НФ устраняет транзитивные зависимости: неключевые атрибуты зависят только от ключа.",
    },
    {
      id: "q6",
      text: "Что означает буква S в INVEST?",
      options: [
        { id: "a", text: "Small — история достаточно маленькая для спринта" },
        { id: "b", text: "Secure — безопасная" },
        { id: "c", text: "Simple — простая" },
      ],
      correctOptionIds: ["a"],
      explanation: "INVEST: Independent, Negotiable, Valuable, Estimable, Small, Testable.",
    },
    {
      id: "q7",
      text: "Какой инструмент лучше всего подходит для быстрой проверки идеи интерфейса?",
      options: [
        { id: "a", text: "Прототип" },
        { id: "b", text: "Схема базы данных" },
        { id: "c", text: "Отчёт о нагрузке" },
      ],
      correctOptionIds: ["a"],
      explanation: "Прототип позволяет стейкхолдерам увидеть решение и дать обратную связь до разработки.",
    },
    {
      id: "q8",
      text: "С чего начинается анализ падения продуктовой метрики?",
      options: [
        { id: "a", text: "С проверки корректности данных и воронки" },
        { id: "b", text: "С немедленного повышения цен" },
        { id: "c", text: "С увольнения команды" },
      ],
      correctOptionIds: ["a"],
      explanation: "Сначала убеждаются, что метрика считается верно, затем ищут продуктовую причину.",
    },
    {
      id: "q9",
      text: "Что означает RPO?",
      options: [
        { id: "a", text: "Допустимую потерю данных по времени при восстановлении" },
        { id: "b", text: "Время ответа API" },
        { id: "c", text: "Долю ошибок сервера" },
      ],
      correctOptionIds: ["a"],
      explanation: "RPO (Recovery Point Objective) задаёт, на какой момент в прошлом мы должны уметь восстановить данные.",
    },
    {
      id: "q10",
      text: "Что такое матрица трассируемости?",
      options: [
        { id: "a", text: "Связь требований с тестами и релизами" },
        { id: "b", text: "График работы команды" },
        { id: "c", text: "Схема сетевой инфраструктуры" },
      ],
      correctOptionIds: ["a"],
      explanation: "Матрица трассируемости показывает, где требование реализовано и проверено.",
    },
    {
      id: "q11",
      text: "Чем аутентификация отличается от авторизации?",
      options: [
        { id: "a", text: "Аутентификация отвечает «кто ты», авторизация — «что тебе можно»" },
        { id: "b", text: "Это одно и то же" },
        { id: "c", text: "Аутентификация проверяет права, авторизация — пароль" },
      ],
      correctOptionIds: ["a"],
      explanation: "Аутентификация подтверждает личность, авторизация определяет права доступа.",
    },
    {
      id: "q12",
      text: "Что такое Given / When / Then?",
      options: [
        { id: "a", text: "Формат записи критериев приёмки" },
        { id: "b", text: "Метод оценки задач" },
        { id: "c", text: "Тип SQL-запроса" },
      ],
      correctOptionIds: ["a"],
      explanation: "Given задаёт контекст, When описывает действие, Then фиксирует ожидаемый результат.",
    },
  ],
});

/* -------------------------------------------------------------------------- */
/*  Exercise payloads                                                          */
/* -------------------------------------------------------------------------- */

const sqlExercisePayload = JSON.stringify({
  kind: "sql",
  description: "База интернет-магазина: customers (покупатели) и orders (заказы).",
  task:
    "Посчитать количество оплаченных заказов (status = 'paid') и сумму по каждому городу. Вернуть колонки: city, paid_orders, total_amount.",
  passPercent: 70,
  starterSql: "-- Напишите запрос с JOIN и GROUP BY\nSELECT ",
  initSql: [
    "CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL);",
    "CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL, amount REAL NOT NULL, status TEXT NOT NULL);",
    "INSERT INTO customers (id, name, city) VALUES (1, 'Иван', 'Москва'), (2, 'Мария', 'Казань'), (3, 'Пётр', 'Москва'), (4, 'Анна', 'Новосибирск');",
    "INSERT INTO orders (id, customer_id, amount, status) VALUES (1, 1, 100, 'paid'), (2, 1, 250.5, 'paid'), (3, 2, 80, 'paid'), (4, 3, 300, 'new'), (5, 4, 150, 'paid'), (6, 2, 20, 'cancelled');",
  ].join("\n"),
  solutionSql:
    "SELECT c.city AS city, COUNT(o.id) AS paid_orders, ROUND(SUM(o.amount), 2) AS total_amount\nFROM customers c\nJOIN orders o ON o.customer_id = c.id\nWHERE o.status = 'paid'\nGROUP BY c.city\nORDER BY total_amount DESC;",
  hints: [
    "Используйте INNER JOIN по customers.id = orders.customer_id.",
    "Фильтр по статусу: WHERE o.status = 'paid' — до GROUP BY.",
    "Агрегаты: COUNT(o.id) и ROUND(SUM(o.amount), 2).",
  ],
});

const userStoryTemplate = JSON.stringify(
  {
    id: "US-001",
    asA: "пользователь портала",
    iWant: "авторизоваться по email",
    soThat: "",
    acceptanceCriteria: [],
    priority: "Must",
  },
  null,
  2
);

const userStorySolution = JSON.stringify(
  {
    id: "US-001",
    asA: "пользователь портала",
    iWant: "авторизоваться по email и паролю",
    soThat: "быстро получать доступ к персональным данным",
    acceptanceCriteria: [
      {
        given: "пользователь находится на странице входа",
        when: "он вводит корректные email и пароль",
        then: "система открывает личный кабинет",
      },
      {
        given: "пользователь ввёл неверный пароль",
        when: "он отправляет форму",
        then: "система показывает сообщение об ошибке",
      },
    ],
    priority: "Must",
    storyPoints: 3,
  },
  null,
  2
);

const restEndpointTemplate = JSON.stringify(
  {
    method: "POST",
    path: "/projects",
    summary: "Создать",
    requestBody: {
      schema: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string" },
        },
      },
    },
    responses: {},
  },
  null,
  2
);

const restEndpointSolution = JSON.stringify(
  {
    method: "POST",
    path: "/projects",
    summary: "Создать новый проект",
    description: "Создаёт проект и возвращает его идентификатор.",
    requestBody: {
      contentType: "application/json",
      required: true,
      schema: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string" },
          description: { type: "string" },
        },
      },
      example: {
        name: "BA/SA LMS",
        description: "Учебная платформа",
      },
    },
    responses: {
      "201": {
        description: "Проект создан",
        schema: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "string" },
          },
        },
      },
      "400": {
        description: "Некорректный запрос",
      },
    },
    authRequired: true,
    tags: ["Projects"],
  },
  null,
  2
);

const useCaseTemplate = JSON.stringify(
  {
    id: "UC-001",
    title: "Вход",
    actor: "Пользователь",
    goal: "Войти",
    preconditions: [],
    mainFlow: [],
    postconditions: [],
  },
  null,
  2
);

const useCaseSolution = JSON.stringify(
  {
    id: "UC-001",
    title: "Авторизация пользователя",
    actor: "Зарегистрированный пользователь",
    goal: "Получить доступ к личному кабинету",
    preconditions: ["Пользователь зарегистрирован в системе"],
    mainFlow: [
      "Пользователь открывает страницу входа",
      "Пользователь вводит email и пароль и отправляет форму",
      "Система проверяет данные и открывает личный кабинет",
    ],
    alternativeFlows: [
      {
        name: "Неверные данные",
        steps: ["Система показывает сообщение об ошибке", "Пользователь может повторить попытку"],
      },
    ],
    postconditions: ["Пользователь авторизован", "Создана сессия"],
  },
  null,
  2
);

/* -------------------------------------------------------------------------- */
/*  Curriculum                                                                 */
/* -------------------------------------------------------------------------- */

const modules: ModuleSeed[] = [
  {
    title: "Основы BA и SA",
    description: "Роли, различия, жизненный цикл разработки ПО.",
    order: 1,
    lessons: [
      {
        title: "Кто такие BA и SA",
        type: "lecture",
        order: 1,
        durationMin: 10,
        content: `# Кто такие BA и SA

## Роли и фокус

**Бизнес-аналитик (BA)** изучает бизнес-проблему и помогает заинтересованным сторонам прийти к решению, которое приносит измеримую ценность.

**Системный аналитик (SA)** переводит бизнес-требования в технические спецификации, понятные команде разработки.

| Аспект | BA | SA |
| --- | --- | --- |
| Главный вопрос | «Зачем?» и «Какую ценность?» | «Как именно реализовать?» |
| Аудитория | Бизнес, заказчик, продукт | Разработчики, тестировщики, архитекторы |
| Результат | Идея, ценность, приоритеты | Спецификация, модели, контракты |

## Общие навыки

- Умение задавать вопросы и слушать
- Структурирование информации
- Работа с неоднозначностью
- Понимание жизненного цикла разработки ПО

## Когда роли объединяют

В небольших командах один человек выполняет обе роли. Важно соблюдать порядок: сначала понять **зачем**, и только потом решать **как**.`,
      },
      {
        title: "Жизненный цикл разработки ПО",
        type: "lecture",
        order: 2,
        durationMin: 12,
        content: `# Жизненный цикл разработки ПО

## Основные этапы

1. Исследование и идея
2. Сбор и анализ требований
3. Проектирование и моделирование
4. Реализация
5. Тестирование
6. Внедрение и поддержка

## Подходы

- **Каскад (Waterfall)** — требования фиксируются заранее, этапы идут последовательно.
- **Agile / Scrum** — короткие итерации, требования уточняются по ходу работы.
- **DevOps** — непрерывная интеграция и доставка.

## Где работает аналитик

Аналитик участвует почти на всех этапах: уточняет ценность на старте, детализирует требования перед спринтом, отвечает на вопросы разработчиков во время реализации и помогает корректно применять изменения.

> Чем раньше найдено расхождение в понимании, тем дешевле его исправить.`,
      },
      {
        title: "Проверка: роли BA и SA",
        type: "test",
        order: 3,
        durationMin: 5,
        content:
          "Ответьте на вопросы. Можно выбрать несколько вариантов, если это указано в вопросе.",
        payload: basicsQuizPayload,
      },
    ],
  },
  {
    title: "Сбор и анализ требований",
    description: "Виды требований, User Stories, Use Cases и критерии приёмки.",
    order: 2,
    lessons: [
      {
        title: "Виды требований и их качество",
        type: "lecture",
        order: 1,
        durationMin: 12,
        content: `# Виды требований и их качество

## Классификация

- **Бизнес-требования** — цели организации.
- **Требования пользователей** — что пользователь хочет делать.
- **Функциональные** — что система должна делать.
- **Нефункциональные** — как система работает: скорость, безопасность, доступность.
- **Ограничения** — законодательство, платформа, интеграции.

## Признаки хорошего требования

- Конкретное и проверяемое
- Полное, без «и тому подобное»
- Непротиворечивое
- С приоритетом
- Прослеживаемое: от идеи до теста

## Пример

**Плохо:** «Система должна быть быстрой».

**Хорошо:** «При 1000 параллельных пользователях главная страница открывается не более чем за 2 секунды в 95% случаев».`,
      },
      {
        title: "User Stories и критерии приёмки",
        type: "lecture",
        order: 2,
        durationMin: 12,
        content: `# User Stories и критерии приёмки

## Формат истории

Как **\<роль\>**, я хочу **\<действие\>**, чтобы **\<ценность\>**.

Пример: как пользователь портала, я хочу авторизоваться по email, чтобы быстро получать доступ к личным данным.

## Критерии приёмки Given / When / Then

- **Given** — исходное состояние
- **When** — действие пользователя
- **Then** — ожидаемый результат

## INVEST

Independent, Negotiable, Valuable, Estimable, **Small**, Testable. История должна помещаться в один спринт и иметь проверяемый результат.

## Приоритеты MoSCoW

Must / Should / Could / Won't — помогает договориться о том, что попадёт в релиз.`,
      },
      {
        title: "Тренажер документа: User Story",
        type: "exercise",
        order: 3,
        durationMin: 15,
        content: `## Задание

Дополните User Story так, чтобы она прошла автоматическую проверку: заполните выгоду (\`soThat\`), добавьте хотя бы один критерий приёмки в формате Given/When/Then и корректный приоритет.`,
        payload: JSON.stringify({
          kind: "artifact",
          description: "Шаблон User Story для истории авторизации пользователя.",
          task: "Исправьте документ так, чтобы он соответствовал Zod-схеме userStory.",
          schemaName: "userStory",
          template: userStoryTemplate,
          exampleSolution: userStorySolution,
          passPercent: 70,
          hints: [
            "Поле soThat должно содержать не менее 5 символов.",
            "Каждый критерий приёмки — объект с полями given, when, then.",
            "Приоритет: Must, Should, Could или Won't.",
          ],
        }),
      },
      {
        title: "Проверка: требования",
        type: "test",
        order: 4,
        durationMin: 5,
        content: "Проверьте знание типов требований, INVEST и критериев приёмки.",
        payload: requirementsQuizPayload,
      },
    ],
  },
  {
    title: "Моделирование и диаграммы",
    description: "BPMN, UML и визуализация сценариев.",
    order: 3,
    lessons: [
      {
        title: "BPMN: моделирование процессов",
        type: "lecture",
        order: 1,
        durationMin: 12,
        content: `# BPMN: моделирование процессов

## Зачем моделировать процесс

BPMN помогает увидеть процесс глазами всех участников, найти лишние шаги и согласовать ответственность.

## Базовые элементы

- **Событие** (круг) — начало, конец, ошибка
- **Задача** (прямоугольник) — отдельная работа
- **Шлюз** (ромб) — ветвление или объединение
- **Поток** (стрелка) — порядок шагов
- **Дорожка** — зона ответственного участника

## Пример сценария авторизации

Старт → Ввод данных → Шлюз «Данные верны?» → Да → Открыть кабинет → Конец; Нет → Показать ошибку → повтор ввода.

> Начинайте с простого: сначала опишите «как есть», затем обсудите «как должно быть».`,
      },
      {
        title: "UML: диаграммы для анализа",
        type: "lecture",
        order: 2,
        durationMin: 12,
        content: `# UML: диаграммы для анализа

## Какие диаграммы применять

| Диаграмма | На какой вопрос отвечает |
| --- | --- |
| Вариантов использования | Кто и что делает с системой |
| Классов | Какие сущности и связи есть |
| Последовательности | В каком порядке объекты обмениваются сообщениями |
| Состояний | Как объект меняет состояния |
| Компонентов | Из каких частей состоит система |

## Практический совет

Начните с вариантов использования, затем разберите ключевые сценарии диаграммой последовательности. Не пытайтесь нарисовать все диаграммы сразу — каждая должна отвечать на конкретный вопрос.`,
      },
      {
        title: "Тренажер документа: Use Case",
        type: "exercise",
        order: 3,
        durationMin: 15,
        content: `## Задание

Дополните описание Use Case: заполните цель, precondition, основной поток (минимум 2 шага) и postcondition. Проверьте документ через Zod-валидацию.`,
        payload: JSON.stringify({
          kind: "artifact",
          description: "Шаблон Use Case для сценария авторизации.",
          task: "Дополните Use Case до соответствия Zod-схеме useCase.",
          schemaName: "useCase",
          template: useCaseTemplate,
          exampleSolution: useCaseSolution,
          passPercent: 70,
          hints: [
            "goal — минимум 5 символов, title — минимум 3.",
            "preconditions и postconditions — массивы с хотя бы одним элементом.",
            "mainFlow — массив минимум из 2 шагов.",
          ],
        }),
      },
      {
        title: "Проверка: моделирование",
        type: "test",
        order: 4,
        durationMin: 5,
        content: "Закрепите элементы BPMN и UML-диаграмм.",
        payload: modelingQuizPayload,
      },
    ],
  },
  {
    title: "Работа с API",
    description: "REST, SOAP, GraphQL, JSON Schema и OpenAPI-контракты.",
    order: 4,
    lessons: [
      {
        title: "REST и JSON Schema",
        type: "lecture",
        order: 1,
        durationMin: 14,
        content: `# REST и JSON Schema

## Принципы REST

- Ресурсы адресуются URL, действия выражаются HTTP-методами
- GET читает, POST создаёт, PUT/PATCH обновляет, DELETE удаляет
- Запрос Stateless: вся необходимая информация есть в самом запросе
- Коды ответа: 2xx — успех, 4xx — ошибка клиента, 5xx — ошибка сервера

## Что фиксировать в контракте эндпоинта

- method и path
- краткое summary
- request body: contentType, схема, пример
- responses с кодами и схемами
- требование авторизации

## JSON Schema

Описывает структуру JSON: типы, обязательные поля, перечисления и форматы. Используется и для валидации, и как источник документации.`,
      },
      {
        title: "Тренажер документа: REST endpoint",
        type: "exercise",
        order: 2,
        durationMin: 20,
        content: `## Задание

Опишите REST-эндпоинт для создания проекта. Документ должен проходить Zod-валидацию: корректные method/path/summary, Body-схема и минимум один ответ.`,
        payload: JSON.stringify({
          kind: "artifact",
          description: "Шаблон описания HTTP-эндпоинта в формате JSON (можно переключить в YAML).",
          task: "Дополните контракт: удлините summary, опишите requestBody и добавьте ответы 201/400.",
          schemaName: "restEndpoint",
          template: restEndpointTemplate,
          exampleSolution: restEndpointSolution,
          passPercent: 70,
          hints: [
            "summary — минимум 5 символов, path начинается с '/'.",
            "requestBody.schema — объект JSON Schema; contentType по умолчанию application/json.",
            "responses — объект, ключом которого является код ответа, например '201'.",
          ],
        }),
      },
      {
        title: "Проверка: API",
        type: "test",
        order: 3,
        durationMin: 5,
        content: "Проверьте знание HTTP-методов, статус-кодов и JSON Schema.",
        payload: apiQuizPayload,
      },
    ],
  },
  {
    title: "Базы данных и SQL",
    description: "ER-модели, нормализация, практика в SQL-песочнице.",
    order: 5,
    lessons: [
      {
        title: "ER-моделирование и нормализация",
        type: "lecture",
        order: 1,
        durationMin: 14,
        content: `# ER-моделирование и нормализация

## Сущности, атрибуты, связи

- **Сущность** — объект предметной области: Клиент, Заказ, Товар
- **Атрибут** — свойство сущности: email, дата, сумма
- **Связь** — 1:1, 1:N или M:N

## Нормальные формы

- **1НФ** — атомарные значения, нет повторяющихся групп
- **2НФ** — все неключевые поля зависят от всего первичного ключа
- **3НФ** — нет транзитивных зависимостей от ключа

## Денормализация

Иногда дублируют данные ради скорости чтения. Такое решение должно быть обосновано и задокументировано.`,
      },
      {
        title: "Тренажер SQL: JOIN и агрегация",
        type: "exercise",
        order: 2,
        durationMin: 15,
        content: `## Задание

Напишите запрос, который вернёт по каждому городу количество оплаченных заказов и сумму этих заказов.

**Требования к результату:** столбцы \`city\`, \`paid_orders\`, \`total_amount\`; сортировка по \`total_amount\` по убыванию.`,
        payload: sqlExercisePayload,
      },
      {
        title: "Проверка: базы данных",
        type: "test",
        order: 3,
        durationMin: 5,
        content: "Закрепите связи, нормальные формы и типы JOIN.",
        payload: sqlQuizPayload,
      },
    ],
  },
  {
    title: "Документация и коммуникация",
    description: "SRS, согласования и работа со стейкхолдерами.",
    order: 6,
    lessons: [
      {
        title: "SRS и документация требований",
        type: "lecture",
        order: 1,
        durationMin: 12,
        content: `# SRS и документация требований

## Типовая структура SRS

1. Введение: цели, аудитория, область
2. Общее описание: контекст, пользователи, ограничения
3. Функциональные требования
4. Нефункциональные требования
5. Внешние интерфейсы
6. Модели и диаграммы
7. Приложения: глоссарий, история изменений

## Требования к документам

- Единый шаблон и нумерация
- Ссылка на источник требования
- История изменений
- Критерии приёмки рядом с требованием

> Документ ценен не объёмом, а тем, что по нему можно однозначно реализовать и проверить функциональность.`,
      },
      {
        title: "Коммуникация со стейкхолдерами",
        type: "lecture",
        order: 2,
        durationMin: 12,
        content: `# Коммуникация со стейкхолдерами

## Кто такие стейкхолдеры

Заказчик, пользователи, продукт, разработка, тестирование, поддержка, юристы — у каждого своя картина успеха.

## Инструменты

- **Интервью и воркшопы** — глубокая проработка идей
- **Обзоры требований** — согласование формулировок
- **Прототипы** — быстрая проверка решения
- **Матрица RACI** — кто отвечает, утверждает, консультирует и информируется

## Работа с конфликтами

Фиксируйте источник требования и приоритет. Договорённости записывайте письменно и отражайте в документации, чтобы команда видела одну и ту же версию правды.`,
      },
      {
        title: "Проверка: документация",
        type: "test",
        order: 3,
        durationMin: 5,
        content: "Проверьте структуру SRS, историю изменений и инструменты коммуникации.",
        payload: docsQuizPayload,
      },
    ],
  },
  {
    title: "Углублённый BA: стратегия и процессы",
    description: "Стратегический анализ, ценность продукта и оптимизация бизнес-процессов.",
    order: 7,
    lessons: [
      {
        title: "Стратегический анализ и ценность",
        type: "lecture",
        order: 1,
        durationMin: 12,
        content: `# Стратегический анализ и ценность

## Зачем BA смотреть на стратегию

Бизнес-аналитик связывает **бизнес-цели** с требованиями к продукту. Если требование не поддерживает стратегию, оно создаёт стоимость без ценности.

## Инструменты

- **SWOT** — сильные и слабые стороны, возможности и угрозы
- **PESTLE** — политические, экономические, социальные, технологические, правовые и экологические факторы
- **OKR** — цели и измеримые ключевые результаты
- **KPI** — метрики, по которым оценивают успех
- **Value Stream Mapping** — поток создания ценности от идеи до клиента

## Как выбрать метрику

Хорошая метрика измерима, привязана к цели и не противоречит другим метрикам. Например: «сократить время оформления заказа с 5 до 2 минут» лучше, чем «улучшить UX».

## Практика

Сформулируйте одну бизнес-цель, 2–3 KPI и проверьте, какие требования её поддерживают, а какие — нет.`,
      },
      {
        title: "Моделирование и оптимизация процессов",
        type: "lecture",
        order: 2,
        durationMin: 14,
        content: `# Моделирование и оптимизация процессов

## BPMN: основные элементы

- **Пул и дорожка** — участник и его зона ответственности
- **Задача** — действие, которое выполняется в процессе
- **Шлюз** — точка ветвления или объединения потоков
- **Событие** — старт, промежуточный результат или завершение
- **Поток управления** — последовательность шагов

## AS-IS и TO-BE

1. Опишите процесс **AS-IS** — как он работает сейчас
2. Найдите узкие места: ожидания, дублирование, ручные операции, лишние согласования
3. Спроектируйте **TO-BE** — как процесс должен работать после изменений
4. Оцените эффект: время цикла, стоимость, качество, удовлетворённость клиента

## Метрики процесса

- Время выполнения (cycle time)
- Пропускная способность
- Доля ошибок и переделок
- Стоимость одной операции

## Типичные ошибки

Автоматизировать хаос без пересмотра процесса; рисовать диаграмму без владельца процесса; не фиксировать исключения и альтернативные ветки.`,
      },
      {
        title: "Проверка: стратегия и процессы",
        type: "test",
        order: 3,
        durationMin: 5,
        content: "Проверьте знание стратегических инструментов и нотации BPMN.",
        payload: JSON.stringify({
          kind: "quiz",
          passPercent: 70,
          questions: [
            {
              id: "q1",
              text: "Что означает аббревиатура OKR?",
              options: [
                { id: "a", text: "Objectives and Key Results" },
                { id: "b", text: "Operational Key Requirements" },
                { id: "c", text: "Order of Key Risks" },
              ],
              correctOptionIds: ["a"],
              explanation: "OKR — это цели (Objectives) и измеримые ключевые результаты (Key Results).",
            },
            {
              id: "q2",
              text: "Какой элемент BPMN используется для ветвления потока?",
              options: [
                { id: "a", text: "Шлюз" },
                { id: "b", text: "Пул" },
                { id: "c", text: "Дорожка" },
              ],
              correctOptionIds: ["a"],
              explanation: "Шлюз (gateway) разветвляет или объединяет потоки управления.",
            },
            {
              id: "q3",
              text: "Что описывает диаграмма AS-IS?",
              options: [
                { id: "a", text: "Текущее состояние процесса" },
                { id: "b", text: "Целевое состояние после изменений" },
                { id: "c", text: "Схему базы данных" },
              ],
              correctOptionIds: ["a"],
              explanation: "AS-IS фиксирует процесс «как есть», а TO-BE — «как должно быть».",
            },
          ],
        }),
      },
    ],
  },
  {
    title: "Практика BA: кейсы и артефакты",
    description: "Разбор реальных кейсов и ключевые артефакты аналитика от идеи до релиза.",
    order: 8,
    lessons: [
      {
        title: "Кейс: анализ падения конверсии",
        type: "lecture",
        order: 1,
        durationMin: 12,
        content: `# Кейс: анализ падения конверсии

## Ситуация

Интернет-магазин заметил, что конверсия в оплату упала на 20% за две недели, хотя трафик не изменился.

## Шаги анализа

1. **Проверьте данные** — корректно ли считается конверсия, нет ли сбоев в аналитике
2. **Разбейте воронку** — регистрация, корзина, доставка, оплата
3. **Сформулируйте гипотезы** — изменение цены, ошибка на шаге оплаты, новый способ доставки
4. **Проверьте гипотезы** — сегменты пользователей, устройства, время, логи и интервью
5. **Подтвердите причину** — сравните метрики до и после изменения

## Вывод для аналитика

Сначала отделяйте проблему данных от проблемы продукта. Затем ищите изменение, совпавшее по времени с падением метрики, и подтверждайте его фактами, а не догадками.`,
      },
      {
        title: "Артефакты аналитика: от идеи до релиза",
        type: "lecture",
        order: 2,
        durationMin: 12,
        content: `# Артефакты аналитика: от идеи до релиза

## Основные документы

- **BRD** — бизнес-требования и обоснование ценности
- **SRS** — спецификация требований к системе
- **User Story и критерии приёмки** — короткие требования для команды
- **Use Case и BPMN** — сценарии и процессы
- **Матрица трассируемости** — связь требований с тестами и релизами

## Definition of Ready и Definition of Done

**DoR** — требование готово к разработке: понятно, оценено, имеет критерии приёмки.
**DoD** — результат готов: реализовано, протестировано, задокументировано и принято заказчиком.

## Практика

Ведите требования в одном месте, фиксируйте версии и изменения. Каждое требование должно иметь владельца, приоритет и способ проверки.`,
      },
      {
        title: "Проверка: практика BA",
        type: "test",
        order: 3,
        durationMin: 5,
        content: "Закрепите подход к анализу кейсов и работе с артефактами.",
        payload: JSON.stringify({
          kind: "quiz",
          passPercent: 70,
          questions: [
            {
              id: "q1",
              text: "Что означает аббревиатура INVEST для User Story?",
              options: [
                { id: "a", text: "Independent, Negotiable, Valuable, Estimable, Small, Testable" },
                { id: "b", text: "Integrated, New, Verified, Estimated, Stable, Tested" },
                { id: "c", text: "Internal, Neutral, Valid, Exact, Short, Timed" },
              ],
              correctOptionIds: ["a"],
              explanation: "INVEST — критерии качественной пользовательской истории.",
            },
            {
              id: "q2",
              text: "Что такое матрица трассируемости?",
              options: [
                { id: "a", text: "Связь требований с тестами и релизами" },
                { id: "b", text: "График работы команды" },
                { id: "c", text: "Схема сетевой инфраструктуры" },
              ],
              correctOptionIds: ["a"],
              explanation: "Матрица трассируемости показывает, где требование реализовано и проверено.",
            },
            {
              id: "q3",
              text: "С чего начинается анализ падения продуктовой метрики?",
              options: [
                { id: "a", text: "С проверки корректности данных и воронки" },
                { id: "b", text: "С немедленного повышения цен" },
                { id: "c", text: "С увольнения команды" },
              ],
              correctOptionIds: ["a"],
              explanation: "Сначала убеждаются, что метрика считается верно, и только потом ищут продуктовую причину.",
            },
          ],
        }),
      },
    ],
  },
  {
    title: "Тестирование и приёмка",
    description: "Тест-дизайн, тест-кейсы, баг-репорты, UAT и качество релиза.",
    order: 9,
    lessons: [
      {
        title: "Тест-дизайн и тест-кейсы",
        type: "lecture",
        order: 1,
        durationMin: 15,
        content: `# Тест-дизайн и тест-кейсы

## Зачем аналитику тестирование

Требование считается выполненным только тогда, когда его можно проверить. Аналитик участвует в тестировании ещё до написания кода: формулирует критерии приёмки, описывает негативные сценарии и помогает тестировщикам понять ожидаемое поведение системы.`,
      },
      {
        title: "Приёмка, UAT и качество релиза",
        type: "lecture",
        order: 2,
        durationMin: 14,
        content: `# Приёмка, UAT и качество релиза

## Приёмочное тестирование

Приёмочное тестирование подтверждает, что система удовлетворяет бизнес-требованиям и готова к внедрению. UAT (User Acceptance Testing) — пользовательское приёмочное тестирование с участием реальных пользователей или представителей бизнеса.`,
      },
      {
        title: "Проверка: тестирование и приёмка",
        type: "test",
        order: 3,
        durationMin: 6,
        content: "Проверьте знание уровней и видов тестирования, тест-дизайна, баг-репортов и приёмки.",
        payload: testingQuizPayload,
      },
    ],
  },
  {
    title: "Интеграции и архитектура",
    description: "Синхронные и асинхронные интеграции, надёжность, архитектура систем и нефункциональные требования.",
    order: 10,
    lessons: [
      {
        title: "Интеграции систем: синхронные и асинхронные",
        type: "lecture",
        order: 1,
        durationMin: 15,
        content: `# Интеграции систем: синхронные и асинхронные

## Зачем аналитику разбираться в интеграциях

Современная система редко работает в одиночку: интернет-магазин общается с платёжным шлюзом и службой доставки, CRM — с почтовым сервисом и складом. Системный аналитик описывает интеграции так, чтобы команда понимала участников, форматы данных, ошибки, повторные отправки и мониторинг.`,
      },
      {
        title: "Архитектура ПО и нефункциональные требования",
        type: "lecture",
        order: 2,
        durationMin: 15,
        content: `# Архитектура ПО и нефункциональные требования

## Зачем системному аналитику понимать архитектуру

Системный аналитик переводит бизнес-требования в требования к системе. Чтобы они были реалистичными и проверяемыми, нужно понимать, из каких частей состоит система, как она масштабируется, где может отказать и какие ограничения накладывает архитектура.`,
      },
      {
        title: "Проверка: интеграции и архитектура",
        type: "test",
        order: 3,
        durationMin: 6,
        content: "Проверьте знание интеграций, надёжности, архитектуры и нефункциональных требований.",
        payload: integrationQuizPayload,
      },
    ],
  },
  {
    title: "Agile, продукт и аналитика данных",
    description: "Scrum, Kanban, приоритизация, продуктовые метрики, воронки, когорты и A/B-тестирование.",
    order: 11,
    lessons: [
      {
        title: "Agile, Scrum и Kanban для BA/SA",
        type: "lecture",
        order: 1,
        durationMin: 15,
        content: `# Agile, Scrum и Kanban для BA/SA

## Что такое Agile

Agile — семейство гибких подходов к разработке, где ценность, работающий продукт, сотрудничество с заказчиком и готовность к изменениям важнее длинных планов и формальной бюрократии. Аналитик в Agile постоянно уточняет требования вместе с командой и заказчиком.`,
      },
      {
        title: "Продуктовая аналитика и метрики",
        type: "lecture",
        order: 2,
        durationMin: 15,
        content: `# Продуктовая аналитика и метрики

## Зачем аналитику продуктовая аналитика

Аналитик помогает не только описать решение, но и понять, приносит ли оно ценность. Для этого нужно уметь работать с метриками: формулировать гипотезы, выбирать показатели, читать воронки и когорты, интерпретировать A/B-тесты и отличать случайные колебания от реальных изменений.`,
      },
      {
        title: "Проверка: Agile и продуктовая аналитика",
        type: "test",
        order: 3,
        durationMin: 6,
        content: "Проверьте знание Scrum, Kanban, приоритизации, продуктовых метрик и A/B-тестирования.",
        payload: agileQuizPayload,
      },
    ],
  },
  {
    title: "Карьера аналитика: портфолио и собеседование",
    description: "Оформление кейсов, тестовые задания, резюме, подготовка к собеседованию и план развития.",
    order: 12,
    lessons: [
      {
        title: "Портфолио и тестовые задания аналитика",
        type: "lecture",
        order: 1,
        durationMin: 14,
        content: `# Портфолио и тестовые задания аналитика

## Зачем аналитику портфолио

Аналитик редко может показать результат работы как дизайнер или разработчик. Его результат — документы, схемы, контракты, решения и изменения в продукте. Портфолио помогает работодателю увидеть, как вы мыслите и что умеете делать руками.`,
      },
      {
        title: "Собеседование BA/SA: вопросы и разбор",
        type: "lecture",
        order: 2,
        durationMin: 15,
        content: `# Собеседование BA/SA: вопросы и разбор

## Этапы найма аналитика

Типичный процесс найма включает скрининг с рекрутером, техническое интервью, тестовое задание или кейс-интервью, интервью с руководителем и финальное обсуждение условий. На каждом этапе проверяют не только знания, но и то, как вы рассуждаете и задаёте вопросы.`,
      },
      {
        title: "Проверка: портфолио и собеседование",
        type: "test",
        order: 3,
        durationMin: 6,
        content: "Проверьте понимание требований к портфолио, тестовым заданиям и подготовке к собеседованию.",
        payload: careerQuizPayload,
      },
    ],
  },
  {
    title: "Итоговая аттестация",
    description: "Комплексная проверка знаний по всем модулям курса.",
    order: 13,
    lessons: [
      {
        title: "Итоговый экзамен BA/SA",
        type: "test",
        order: 1,
        durationMin: 20,
        content: "Итоговая проверка знаний по всем модулям курса: требования, моделирование, API, данные, документация, интеграции, тестирование и продуктовые метрики.",
        payload: finalExamPayload,
      },
    ],
  },
];

// Expanded lecture theory lives in prisma/content/*.ts. Titles must match
// lesson titles above; the loop overrides the short inline lecture drafts.
for (const module of modules) {
  for (const lesson of module.lessons) {
    const expanded = lectureContent[lesson.title];
    if (expanded) lesson.content = expanded;
  }
}

/* -------------------------------------------------------------------------- */
/*  Idempotent seeding                                                         */
/* -------------------------------------------------------------------------- */

async function upsertLesson(moduleId: string, lesson: LessonSeed) {
  const existing = await prisma.lesson.findFirst({
    where: { moduleId, title: lesson.title },
  });

  const data = {
    moduleId,
    title: lesson.title,
    type: lessonTypeSchema.parse(lesson.type),
    order: lesson.order,
    durationMin: lesson.durationMin ?? null,
    content: lesson.content,
    payload: lesson.payload ?? null,
  };

  if (existing) {
    return prisma.lesson.update({ where: { id: existing.id }, data });
  }
  return prisma.lesson.create({ data });
}

async function upsertModule(courseId: string, module: ModuleSeed) {
  const existing = await prisma.module.findFirst({
    where: { courseId, title: module.title },
  });

  const saved =
    existing ?
      await prisma.module.update({
        where: { id: existing.id },
        data: {
          description: module.description,
          order: module.order,
        },
      })
    : await prisma.module.create({
        data: {
          courseId,
          title: module.title,
          description: module.description,
          order: module.order,
        },
      });

  for (const lesson of module.lessons) {
    await upsertLesson(saved.id, lesson);
  }

  return saved;
}

async function main() {
  const passwordHash = await bcrypt.hash("student123", 10);

  const user = await prisma.user.upsert({
    where: { email: "student@local.dev" },
    update: {},
    create: {
      email: "student@local.dev",
      name: "Студент",
      passwordHash,
    },
  });

  const course = await prisma.course.upsert({
    where: { slug: "ba-sa-foundations" },
    update: {
      title: "Бизнес- и системный анализ",
      description:
        "Практический курс по BA/SA: требования, моделирование, API, базы данных, интеграции, тестирование и документация.",
      order: 1,
      published: true,
    },
    create: {
      slug: "ba-sa-foundations",
      title: "Бизнес- и системный анализ",
      description:
        "Практический курс по BA/SA: требования, моделирование, API, базы данных, интеграции, тестирование и документация.",
      order: 1,
      published: true,
    },
  });

  for (const module of modules) {
    await upsertModule(course.id, module);
  }

  const lessonCount = modules.reduce((sum, m) => sum + m.lessons.length, 0);

  console.log("Seeded:", {
    user: user.email,
    course: course.slug,
    modules: modules.length,
    lessons: lessonCount,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
