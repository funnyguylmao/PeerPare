import { useState } from 'react';
import students from "./students_base.json";

// выбор предметов и школ с базы студентов
const subjects = [...new Set(students.flatMap((s) => [...s.can_help, ...s.need_help].map((x) => x.subject)))];
const schools = [...new Set(students.map((s) => s.school))];

// проверяет есть ли совпадение предметов
const overlap = (needs, offers) =>
  needs.some((n) => offers.some((o) => o.subject === n.subject));

const fits = (a, b) =>
  a.id !== b.id &&
  overlap(a.need_help, b.can_help) &&
  overlap(b.need_help, a.can_help) &&
  (a.format === b.format || a.format.includes("/") || b.format.includes("/"));

// дает баллы за совпадение профилей
const score = (a, b) =>
  40 +
  (Math.abs(a.grade - b.grade) <= 1 ? 15 : 0) +
  (a.school === b.school ? 10 : 0) +
  (b.rating >= 4.8 ? 5 : 0);

// загружает ппрофиль с памяти
const loadProfile = () => {
  try {
    const profile = JSON.parse(localStorage.getItem("me"));
    if (!profile || typeof profile !== "object" || typeof profile.name !== "string" ||
      !Array.isArray(profile.can_help) || !Array.isArray(profile.need_help)) return null;
    const usedIds = new Set(students.map((student) => student.id));
    const profileId = Number.isInteger(profile.id) && !usedIds.has(profile.id)
      ? profile.id
      : Math.max(...usedIds) + 1;
    return { ...profile, id: profileId };
  } catch {
    return null;
  }
};

export default function App() {
  // если существет уже созданный профиль то загружает его
  const [me, setMe] = useState(loadProfile);
  const [requests, setRequests] = useState(
    () => JSON.parse(localStorage.getItem("requests")) || {});

  function setStatus(id, status) {
    const next = { ...requests, [id]: status };
    localStorage.setItem("requests", JSON.stringify(next));
    setRequests(next);
  }
  // редактирование профиля
  const [isEditing, setIsEditing] = useState(false);
  // когда форма заполнена не корректно то выводит ошибку
  const [formError, setFormError] = useState("");

  // сохраняет профиль
  function save(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const list = (key) => f.getAll(key).map((subject) => ({ subject, topic: ""}));
    const needsHelp = list("need");
    // выдает ошику если не выьраны предметы
    if (needsHelp.length === 0) {
      setFormError("Выберите хотя бы один предмет, по которому нужна помощь.");
      e.target.querySelector('input[name="need"]')?.focus();
      return;
    }
    setFormError("");
    const profile = {
      // если профиль создан то сохраняет айди иначе создает новый
      id: me?.id ?? Math.max(...students.map((student) => student.id)) + 1,
      name: f.get("name"),
      grade: Number(f.get("grade")),
      school: f.get("school"),
      format: f.get("format"),
      can_help: list("can"),
      need_help: needsHelp,
      available_days: "",
      rating: 5.0,
    };
    localStorage.setItem("me", JSON.stringify(profile));
    setMe(profile);
    setIsEditing(false);
  }

  // когда создан профиль то показывает приветствие
  if (me && !isEditing) {
    // фильтрует студентов по совпадению предметов и формата, сортирует по баллам и рейтингу
    const matches = students
      .filter((s) => fits(me, s))
      .map((s) => ({ ...s, points: score(me, s) }))
      .sort((a, b) => b.points - a.points || b.rating - a.rating || a.id - b.id);

    return (
      <main>
        <h1>Привет, {me.name}!</h1>
        <p>Встречайтесь в школе или общественных местах и предупредите родителей или учителя</p>
        {matches.map((s) => (
          <div key={s.id}>
            <p>{s.name}, {s.grade} класс: {s.points} баллов</p>
            {!requests[s.id] && (
              <button onClick={() => setStatus(s.id, "sent")}>Отправить заявку</button>
            )}
            {requests[s.id] === "sent" && (
              <button onClick={() => setStatus(s.id, "confirmed")}>Подтвердить встречу</button>
            )}
            {requests[s.id] === "confirmed" && <b>Встреча подтверждена ✅</b>}
          </div>
        ))}
        <button type="button" onClick={() => setIsEditing(true)}>Изменить профиль</button>
        <p>P.S. Демо, заявки ни куда не отправляются</p>
      </main>
    );
  }

  // предметы в виде чекбоксов
  const checks = (key) => subjects.map((s) => (
    <label key={s}>
      <input type="checkbox" name={key} value={s} defaultChecked={me?.[key === "can" ? "can_help" : "need_help"]?.some((item) => item.subject === s)} />
      {s}
    </label>
  ));

  // создание профиля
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
      {formError && <p role="alert">{formError}</p>}
      <button type="submit">Сохранить профиль</button>
    </form>
  );
}
