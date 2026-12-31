import { Panorama } from "./Panorama";
import React from "react";
import { ArrowRight, UserRound } from "lucide-react";
import { load } from "./common";
import "./home.css";
import "./world.css";
import "./panorama.css";
export function Home({ ctx }) {
  const recent = load("rainy-resume-" + (ctx.user?.id || "guest"), "");
  const resume = ctx.lessons.some(
    (l) => l.id === recent && (l.free || ctx.pro),
  );
  return (
    <div className="academyHome skyHome">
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
        <section className="skyHero">
          <Panorama />
          <div>
            <h1>
              <span>AI</span> ашиглаж
              <br />
              <em>суръя.</em>
            </h1>
            <p>Rainy багштай хамт анхны бүтээлээ хий.</p>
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
      </main>
    </div>
  );
}
