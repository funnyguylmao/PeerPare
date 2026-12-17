import { useState } from 'react';
import students from "./students_base.json";

export default function App() {
  const [me, setMe] = useState(null);

  return (
    <main>
      <h1>{me ? `Привет, ${me.name}!` : "Кто вы?"}</h1>
      {students.map((s) => (
        <button key={s.id} onClick={() => setMe(s)}>
          {s.name}, класс {s.grade}
        </button>
      ))}
    </main>
  );
}