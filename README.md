# 🎮 SchoolQuest

Образовательная платформа для детей начальной школы.
Разработана для Евы Цюрупы, 3 класс, кантон Тичино, Лугано, Швейцария.
Интерфейс полностью на итальянском языке.

🔗 **Продакшн:** https://schoolquest.vercel.app

---

## Стек

| Инструмент | Версия |
|---|---|
| Next.js (App Router + Turbopack) | 16.2.9 |
| React | 19 |
| TypeScript | 5 |
| Tailwind CSS | v4 |
| Framer Motion | 12 |

---

## Что сделано

### Страницы предметов

Каждый предмет — отдельный маршрут с полной системой уроков: sequential unlock, LessonEngine, ResultScreen, сохранение прогресса в localStorage.

| Маршрут | Предмет | Уроков | Упражнений |
|---|---|---|---|
| `/italiano` | 🇮🇹 Italiano | 5 | 45 |
| `/francais` | 🇫🇷 Français | 5 | 50 |
| `/english` | 🇬🇧 English | 5 | 50 |
| `/russo` | 🇷🇺 Русский язык | 5 | 50 |
| `/ucraino` | 🇺🇦 Ucraino | 5 | 50 |
| `/matematica` | 🔢 Matematica | 5 | 46 |
| `/logica` | 🧠 Logica | 5 | 50 |
| `/natura` | 🌿 Natura e Ambiente | 5 | 50 |
| `/geografia` | 🗺️ Geografia | 5 | 50 |
| `/informatica` | 💻 Informatica | 5 | 50 |

**`/parent`** — панель для родителей (PIN: `1234`):
- DailyReport: миссии дня, звёзды, серия, просроченные
- Список всех миссий с фильтрами и статусами
- Форма создания новой миссии (предмет, срок, звёзды)
- 10 шаблонов быстрых миссий

---

### Система упражнений

**`LessonEngine`** — движок упражнений (полноэкранный оверлей):
- **Quiz** — 4 варианта ответа, зелёный/красный фидбек, авто-переход через 1200ms
- **Typing** — ввод текста, сравнение без учёта регистра
- **Flashcard** — переворот карточки + самооценка (Ho capito / Riprovo)
- Shake-анимация при ошибке, прогресс-бар, счётчик N/Total
- При ошибке вызывает `storage.addMistake()` для трекинга слабых мест

**`ResultScreen`** — экран результатов:
- ≥80% → 3 звезды, ≥60% → 2 звезды, иначе → 1 звезда
- Пружинная анимация появления звёзд
- До 3 разобранных ошибок с правильными ответами
- Кнопки «Повторить» и «На главную»

**Sequential unlock** — каждый следующий урок открывается только после завершения предыдущего.

---

### Компоненты

**`Header`** — липкая шапка, адаптивная:
- Живые дата и время на итальянском (обновление каждую минуту)
- Бейдж сезона (🌸 / ☀️ / 🍂 / ❄️) с автоопределением
- Три интерактивных tooltip: SVG-часы с живыми стрелками, мини-календарь, четыре сезона
- Аватар → ProfileModal, поддержка замены фото

**`DailyLearningCard`** — герой-блок главной:
- Приветствие по имени, прогресс-бар миссий
- Секции: 🎯 Missioni / 🔧 Da correggere / 🚀 Da migliorare
- Анимированный skeleton при загрузке

**`ProfileModal`** — профиль ребёнка:
- Desktop: fade+scale, Mobile: slide-up снизу
- Настроение дня, статистика, следующая цель, топ предметы, последнее достижение

**`MotivationBlock`** — блок статистики на главной:
- 🔥 Дни подряд · ⭐ Звёзды · 🏆 Медали — реальные данные из storage
- Числа считаются анимированно при загрузке
- Обновляется при завершении урока (событие `sq:stats-updated`) и при фокусе вкладки

---

### Данные и хранилище

**`src/lib/storage.ts`** — `StorageService` (localStorage):
- Все методы `async` — смена на Supabase не затронет вызывающий код
- Seed-данные для Евы (`user_1`) создаются один раз при первом запуске
- `ensureMissions(userId, missions[])` — идемпотентный сид миссий для любого предмета
- `saveLessonResult` / `getLessonResult` — прогресс по урокам
- `updateMissionStatus` — начисляет звёзды и диспатчит `sq:stats-updated`
- `addMistake` — трекинг ошибок с дедупликацией по теме

**`src/data/*.json`** — данные уроков и упражнений по каждому предмету (10 файлов).

---

## Структура проекта

```
src/
  app/
    layout.tsx               # Root layout, lang="it", метаданные
    page.tsx                 # Главная страница
    italiano/page.tsx
    francais/page.tsx
    english/page.tsx
    russo/page.tsx
    ucraino/page.tsx
    matematica/page.tsx
    logica/page.tsx
    natura/page.tsx
    geografia/page.tsx
    informatica/page.tsx
    parent/page.tsx          # Панель родителей (PIN: 1234)
  components/
    Header.tsx
    DailyLearningCard.tsx
    ProfileModal.tsx
    LessonEngine.tsx         # Движок упражнений
    ResultScreen.tsx         # Экран результатов
    MotivationBlock.tsx      # Блок 🔥⭐🏆 с реальными данными
  data/
    italiano-lessons.json
    francais.json
    english.json
    russo.json
    ucraino.json
    matematica.json
    logica.json
    natura.json
    geografia.json
    informatica.json
  lib/
    storage.ts               # StorageService (localStorage → Supabase)
  types/
    index.ts                 # User, Mission, Mistake, GrowthChallenge, DailyState

public/
  eva.jpg                    # Аватар по умолчанию
```

---

## Роли пользователей

| Роль | Доступ |
|---|---|
| `child` | Уроки, миссии, прогресс, достижения |
| `parent` | Статистика, создание миссий (`/parent`, PIN: 1234) |
| `teacher` | Весь класс, задания (в разработке) |
| `admin` | Управление организацией (в разработке) |

---

## Что впереди

- [ ] Аутентификация (`/login`) — реальные пользователи вместо `user_1`
- [ ] Миграция: localStorage → Supabase/PostgreSQL
- [ ] Панель учителя (`/teacher`)
- [ ] Рейтинг класса и соревнования
- [ ] Бейджи мастерства по предметам
- [ ] Push-уведомления для напоминаний о занятиях

---

## Разработка

```bash
npm run dev     # localhost:3000
npm run build   # production build
npm run lint    # проверка кода
```

---

Разработано с ❤️ в Лугано, Тичино 🇨🇭
