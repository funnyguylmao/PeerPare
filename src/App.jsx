import { useState } from 'react';
import students from "./students_base.json";

// собирает прдметы и школы из базы
const subjects = [...new Set(students.flatMap((s) => [...s.can_help, ...s.need_help].map((x) => x.subject)))];
const schools = [...new Set(students.map((s) => s.school))];
const aaaaaaaaaaaaaaaaaaaa = "пожалуйста помогите я ща умру";

// может ли кто то помочь мне
const overlap = (needs, offers) =>
  needs.some((n) => offers.some((o) => o.subject === n.subject));

// показ ученика если может помочь
const fits = (a, b) =>
  a.id !== b.id &&
  overlap(a.need_help, b.can_help) &&
  (a.format === b.format || a.format.includes("/") || b.format.includes("/"));

// счетчик баллов по критериям
const score = (a, b) =>
  40 +
  (overlap(b.need_help, a.can_help) ? 30 : 0) +
  (Math.abs(a.grade - b.grade) <= 1 ? 15 : 0) +
  (a.school === b.school ? 10 : 0) +
  (b.rating >= 4.8 ? 5 : 0);

// загрузка профиля
const loadProfile = () => {
  try {
    const profile = JSON.parse(localStorage.getItem("me"));
    if (!profile || typeof profile !== "object" || typeof profile.name !== "string" ||
      !Array.isArray(profile.can_help) || !Array.isArray(profile.need_help)) return null;
    // проверка если айди занят
    const usedIds = new Set(students.map((student) => student.id));
    const profileId = Number.isInteger(profile.id) && !usedIds.has(profile.id)
      ? profile.id
      : Math.max(...usedIds) + 1;
    return { ...profile, id: profileId };
  } catch {
    return null;
  }
};

const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const parseDays = (str) =>
  days.filter((d) => (str || "").toLowerCase().includes(d.toLowerCase()));
const commonDays = (a, b) => {
  const bDays = parseDays(b.available_days);
  return parseDays(a.available_days).filter((d) => bDays.includes(d));
};

export default function App() {
  // заставка
  const [intro, setIntro] = useState(() => !loadProfile());
  // вилео заставки
  const [videoDone, setVideoDone] = useState(false);
  // если сущ. профиль то загружает
  const [me, setMe] = useState(loadProfile);
  // хранение заявок и благодарностей по айди учеников
  const [requests, setRequests] = useState(
    () => JSON.parse(localStorage.getItem("requests")) || {});
  const [thanks, setThanks] = useState(
    () => JSON.parse(localStorage.getItem("thanks")) || {});

  // изменение статуса заявки
  function setStatus(id, status) {
    const next = { ...requests, [id]: status };
    localStorage.setItem("requests", JSON.stringify(next));
    setRequests(next);
  }

  // отправление благодарности
  function say(id) {
    if (thanks[id]) return;
    const next = { ...thanks, [id]: 1 };
    localStorage.setItem("thanks", JSON.stringify(next));
    setThanks(next);
  }

  // геймификация с помощью значков
  const badge = (n) => (n >= 5 ? "🏆 Легенда" : n >= 3 ? "⭐ Помощник" : n >= 1 ? "🌱 Новичок" : "");
  // редактирование профиля или нет
  const [isEditing, setIsEditing] = useState(false);
  // ошибка
  const [formError, setFormError] = useState("");
  // страница встреч
  const [view, setView] = useState("matches");

  // Читаем форму, проверяем данные и сохраняем профиль в браузере.
  function save(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    // выбранные чекбоксы в список предметов
    const list = (key) => f.getAll(key).map((subject) => ({ subject, topic: ""}));
    const needsHelp = list("need");
    // ошибка если не выьраны предметы
    if (needsHelp.length === 0) {
      setFormError("Выберите хотя бы один предмет, по которому нужна помощь.");
      e.target.querySelector('input[name="need"]')?.focus();
      return;
    }
    setFormError("");
    const profile = {
      // при редактировании оставляем старый айди а для нового профиля берём свободный
      id: me?.id ?? Math.max(...students.map((student) => student.id)) + 1,
      name: f.get("name"),
      grade: Number(f.get("grade")),
      school: f.get("school"),
      format: f.get("format"),
      can_help: list("can"),
      need_help: needsHelp,
      available_days: f.getAll("days").join(", "),
      rating: 5.0,
    };
    localStorage.setItem("me", JSON.stringify(profile));
    setMe(profile);
    setIsEditing(false);
  }
// функция заставки
  if (intro) {
    return (
      <main className="intro">
        <video
          src={`${import.meta.env.BASE_URL}intro.mp4`}
          autoPlay
          muted
          playsInline
          onEnded={() => setVideoDone(true)}
        />
        {videoDone
          ? <button className="intro-btn" onClick={() => setIntro(false)}>Начать</button>
          : null}
      </main>
    );
  }
  // если профиль не редактиреуеься то показывает список подходящих студентов
  if (me && !isEditing) {
    const matches = students
      .filter((s) => fits(me, s))
      .map((s) => ({ ...s, points: score(me, s) }))
      .sort((a, b) => b.points - a.points || b.rating - a.rating || a.id - b.id);

    // группы встреч: подтверждённые и отправленные
    const total = Object.keys(thanks).length;
    const confirmed = students.filter((s) => requests[s.id] === "confirmed");
    const pending = students.filter((s) => requests[s.id] === "sent");

    if (view === "sessions") {
      return (
        <main>
          {/* меню встреч */}
          <button onClick={() => setView("matches")}>← Назад к поиску</button>
          <h1>Мои встречи</h1>
          <p>Благодарностей отправлено: {total} {badge(total)}</p>

          <h2>Подтверждённые ✅</h2>
          {confirmed.length === 0 && <p>Пока пусто, отправь заявку кому-нибудь 😉</p>}
          {confirmed.map((s) => (
            <div key={s.id}>
              <p><b>{s.name}</b>, {s.grade} класс</p>
              <p>{s.school}, {s.format}</p>
              <p>Поможет по: {s.can_help
                .filter((c) => me.need_help.some((n) => n.subject === c.subject))
                .map((c) => c.subject).join(", ")}</p>
              <p>Общие дни: {commonDays(me, s).join(", ") || "уточните у напарника"}</p>
              {thanks[s.id]
                ? <span>Спасибо отправлено 💛</span>
                : <button onClick={() => say(s.id)}>Сказать спасибо 💛</button>}
            </div>
          ))}

          <h2>Ждут ответа ⏳</h2>
          {pending.length === 0 && <p>Нет активных заявок</p>}
          {pending.map((s) => (
            <div key={s.id}>
              <p>{s.name}, {s.grade} класс</p>
              <button onClick={() => setStatus(s.id, null)}>Отменить заявку</button>
            </div>
          ))}
        </main>
      );
    }

    return (
      <main>
        {/* главное меню */}
        <h1>Привет, {me.name}!</h1>
        <p>Встречайтесь в школе или общественных местах и предупредите родителей или учителя</p>
        <button onClick={() => setView("sessions")}>Мои встречи ({confirmed.length})</button>
        {matches.map((s) => (
          <div key={s.id}>
            <p>{s.name}, {s.grade} класс: {s.points} баллов</p>
            <p>
              {commonDays(me, s).length
                ? `Общие дни: ${commonDays(me, s).join(", ")}`
                : "Нет общих дней"}
            </p>
            {!requests[s.id] && (
              <button onClick={() => setStatus(s.id, "sent")}>Отправить заявку</button>
            )}
            {requests[s.id] === "sent" && (
              <button onClick={() => setStatus(s.id, "confirmed")}>Подтвердить встречу</button>
            )}
            {requests[s.id] === "confirmed" && (
            <>
              <b>Встреча подтверждена ✅</b>
              {thanks[s.id]
                ? <span> Спасибо отправлено 💛</span>
                : <button onClick={() => say(s.id)}>Сказать спасибо 💛</button>}
            </>
          )}
          </div>
        ))}
        <button type="button" onClick={() => setIsEditing(true)}>Изменить профиль</button> 
        <p>Благодарностей отправлено: {total} {badge(total)}</p>
        <p>P.S. Это демо, заявки ни куда не отправляются</p>
      </main>
    );
  }

  // создание чекбоксов для каждого предмета
  const checks = (key) => subjects.map((s) => (
    <label key={s}>
      <input type="checkbox" name={key} value={s} defaultChecked={me?.[key === "can" ? "can_help" : "need_help"]?.some((item) => item.subject === s)} />
      {s}
    </label>
  ));

  // меню анкеты профиля
  return (
    <form onSubmit={save}>
      <input name="name" placeholder="Имя" defaultValue={me?.name ?? ""} required />
      <select name="grade" defaultValue={String(me?.grade ?? 9)}>
        <option>9</option>
        <option>10</option>
        <option>11</option>
      </select>
      <select name="school" defaultValue={me?.school ?? schools[0]}>
        {schools.map((s) => <option key={s}>{s}</option>)}
      </select>
      <select name="format" defaultValue={me?.format}>
        <option>очно</option>
        <option>онлайн</option>
        <option>очно / онлайн</option>
      </select>
      <fieldset><legend>Могу помочь</legend>{checks("can")}</fieldset>
      <fieldset><legend>Нужна помощь</legend>{checks("need")}</fieldset>
      <fieldset>
        <legend>Удобные дни</legend>
        {days.map((d) => (
          <label key={d}>
            <input type="checkbox" name="days" value={d}
              defaultChecked={parseDays(me?.available_days).includes(d)} />
            {d}
          </label>
        ))}
      </fieldset>
      {formError && <p role="alert">{formError}</p>}
      <button type="submit">Сохранить профиль</button> <button onClick={() => { localStorage.clear(); location.reload(); }}>Сбросить всё</button>
    </form>
  );
}
// помогите ничего не работает