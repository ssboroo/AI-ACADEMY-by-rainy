import React from "react";
import { ArrowRight, UserRound } from "lucide-react";
import { load } from "./common";
import "./home.css";
const cards = [
  ["chat", "ChatGPT ашиглах", "rainy/1/0/0"],
  ["poster", "Постер зохиох", "rainy/4/9"],
  ["film", "Видео бүтээх", "rainy/5"],
  ["sound", "Дуу бүтээх", "rainy/6"],
];
export function Home({ ctx }) {
  const recent = load("rainy-resume-" + (ctx.user?.id || "guest"), "");
  const resume = ctx.lessons.some(
    (l) => l.id === recent && (l.free || ctx.pro),
  );
  return (
    <div className="academyHome">
      <header className="frontHead">
        <a className="logo" href="#rainy">
          <img width="40" alt="" src="/mark.svg" />
          <div>
            Rainy<span>AI ACADEMY</span>
          </div>
        </a>
        <nav aria-label="Үндсэн цэс">
          <a href="#courses">Хичээлүүд</a>
          <a href="#levels">Хөтөлбөр</a>
          <a href="#plans">Үнэ</a>
        </nav>
        {ctx.user ? (
          <a className="frontAuth" href="#account">
            <UserRound />
            Миний бүртгэл
          </a>
        ) : (
          <button className="frontAuth" onClick={ctx.sign}>
            <UserRound />
            Нэвтрэх
          </button>
        )}
      </header>
      <main>
        <section className="steppe">
          <img
            src="/home/steppe.webp"
            fetchPriority="high"
            alt="Монголын тал нутаг дээгүүр үүлэн дээр хөвөх Rainy багш"
          />
          <div>
            <h1>
              AI ашиглаж
              <br />
              <em>суръя.</em>
            </h1>
            <p>Анхны бүтээлээ Rainy багштай хамт хийгээрэй.</p>
            <a
              href={resume ? "#rainy/" + recent : "#rainy/1/0/0"}
              className="frontStart"
            >
              {resume ? "Үргэлжлүүлэх" : "Үнэгүй эхлэх"}
              <ArrowRight />
            </a>
            <small>11 түвшин　·　1,000 хичээл</small>
          </div>
        </section>
        <section className="frontPaths">
          <div>
            <h2>Юу бүтээж сурмаар байна вэ?</h2>
            <a href="#levels">
              Бүгдийг үзэх <ArrowRight />
            </a>
          </div>
          <ul>
            {cards.map(([img, title, path]) => (
              <li key={img}>
                <a href={"#" + path}>
                  <div>
                    <img
                      src={"/home/" + img + ".webp"}
                      alt=""
                      width="362"
                      height="226"
                    />
                  </div>
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
