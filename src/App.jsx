import { useState } from 'react';
import students from "./students_base.json";

// выбор предметов и школ с базы студентов
const subjects = [...new Set(students.flatMap((s) => [...s.can_help, ...s.need_help].map((x) => x.subject)))];
const schools = [...new Set(students.map((s) => s.school))];

export default function App() {
  // если существет уже созданный профиль то загружает его
  const [me, setMe] = useState(() => JSON.parse(localStorage.getItem("me")));

  // сохраняет профиль
  function save(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const list = (key) => f.getAll(key).map((subject) => ({ subject, topic: ""}));
    const profile = {
      id: 51,
      name: f.get("name"),
      grade: Number(f.get("grade")),
      school: f.get("school"),
      format: f.get("format"),
      can_help: list("can"),
      need_help: list("need"),
      available_days: "",
      rating: 5.0,
    };
    localStorage.setItem("me", JSON.stringify(profile));
    setMe(profile);
  }

  // когда создан профиль то показывает приветствие
  if (me) return <h1>Привет, {me.name}!</h1>;

  // уроки в виде чекбоксов
  const checks = (key) => subjects.map((s) => (
    <label key={s}>
      <input type="checkbox" name={key} value={s} />
      {s}
    </label>
  ));

  // создание профиля
  return (
    <form onSubmit={save}>
      <input name="name" placeholder="Имя" required />
      <select name="grade">
        <option>9</option>
        <option>10</option>
        <option>11</option>
      </select>
      <select name="school">
        {schools.map((s) => <option key={s}>{s}</option>)}
      </select>
      <select name="format">
        <option>очно</option>
        <option>онлайн</option>
        <option>очно / онлайн</option>
      </select>
      <fieldset><legend>Могу помочь</legend>{checks("can")}</fieldset>
      <fieldset><legend>Нужна помощь</legend>{checks("need")}</fieldset>
      <button type="submit">Создать профиль</button>
    </form>
  );
}
