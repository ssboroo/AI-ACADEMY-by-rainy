import React, { useEffect, useState } from "react";
import { api } from "./common";
const lessons = [
  [
    "Асуудлын хүрээ",
    "Хэн ямар ажлыг хэдий хугацаанд хийдгийг эхлээд хэмж. Нэг өөрчлөлтийн үр дүнг бусад хүчин зүйлээс ялгахын тулд ижил хэмжээтэй даалгавар ашигла.",
    "Дэлгүүрийн ажилтан 10 асуултад 30 минут зарцуулдаг. Зорилт нь 20 минут, үнэ буруу хэлсэн тохиолдол 0.",
    "Хэрэглэгч, эхний хэмжилт, зорилтот босгоо бич.",
  ],
  [
    "Нотолгоо ба нууцлал",
    "Шийдвэр бүрийн ард эхийн хувилбар, хүчинтэй хугацааг тэмдэглэ. Бодит хүний нэр, утас, нууц түлхүүрийг жишээнд бүү оруул.",
    "Хүргэлтийн журам v2-д хотын тариф 7000 ₮. Орон нутгийн тариф байхгүй тул туслах таамаглахгүй.",
    "Нэргүй өгөгдөл, эхийн огноо, дутуу мэдээлэлтэй ажиллах дүрмээ бич.",
  ],
  [
    "Давтаж болох шийдэл",
    "Өөр хүн давтан туршихад хүрэлцэх оролт, заавар, хүлээгдэж буй гаралтыг бэлтгэ. Хариу үүсгэхээс өмнө шаардлагатай нөхцөлүүдийг шалга.",
    "«Хэдээр хүргэх вэ?» → бүс дутуу → «Аль хотод вэ?» → «Улаанбаатар» → «7000 ₮, журам v2».",
    "Өөрийн заавар, нэг жишээ оролт, алхам бүрийн үр дүнг үзүүл.",
  ],
  [
    "Туршилтын тайлан",
    "Энгийн, хязгаарын, мэдээлэл дутуу гурван сорилд хүлээлтээ урьдчилан бич. Бодит гаралтыг хүлээлттэй тулга. Хугацааны хэмнэлтэд хүний хяналтыг багтаа.",
    "Хотын үнэ зөв, бүсгүй үед лавласан ч үл мэдэгдэх бүсэд үнэ зохиов. 2/3 зөв. Хугацаа 18 минут болсон ч үнийн босго зөрчсөн.",
    "Гурван сорилын хүлээлт, ажигласан хариу, хэмжилтээ тайлагна. Rainy доторх жишээг ашигласан бол жишиг өгөгдөл гэдгийг тодруул. Туршаагүй дүнг бүү зохио.",
  ],
  [
    "Төслийн хамгаалалт",
    "Хамгийн ноцтой алдаагаа сонгоод засварын өмнөх ба дараах үр дүнг харьцуул. Юуг хараахан нотлоогүйгээ хэл. Батламжийн гарын үсэг нь олгогч, өгөгдлийн бүрэн бүтэн байдлыг шалгахад ашиглагдана.",
    "Үл мэдэгдэх бүсийг ажилтанд шилжүүлэв. Өмнөх гурван сорил тэнцсэн ч шинэ бүсэд туршаагүй тул эхлээд хяналттай ашиглана.",
    "Алдаа, хийсэн засвар, давтан сорил, үлдсэн хязгаарлалтаа тайлбарла.",
  ],
];
function Review({ p, run, busy }) {
  return (
    <form
      className="panel stack"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        run("review", {
          id: p.id,
          marks: lessons.map((_, i) => f.has("m" + i)),
          feedback: f.get("feedback"),
        });
      }}
    >
      <h3>Үнэлэх төсөл · {p.id.slice(0, 8)}</h3>
      {JSON.parse(p.work).map((s, i) => (
        <div key={i}>
          <strong>{lessons[i][0]}</strong>
          <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {s}
          </p>
          <label>
            <input type="checkbox" name={"m" + i} /> Шалгуур хангасан
          </label>
        </div>
      ))}
      <textarea
        aria-label="Багшийн зөвлөмж"
        required
        minLength={10}
        maxLength={1000}
        name="feedback"
        placeholder="Нотолгоонд тулгуурласан зөвлөмж"
      />
      <button disabled={busy} className="primary">
        Үнэлгээг батлах
      </button>
    </form>
  );
}
export function Graduation({ user }) {
  const [d, set] = useState(null),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  async function run(action, body) {
    wait(true);
    say("");
    try {
      if (action) await api("graduation/" + action, body);
      set(await api("graduation"));
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    run();
  }, []);
  const marks = d?.marks && JSON.parse(d.marks);
  return (
    <section className="panel stack graduation">
      <h2>Төгсөлтийн төсөл</h2>
      {d?.queue.length > 0 && (
        <h3>Үнэлгээ хүлээж буй ажил · {d.queue.length}</h3>
      )}
      <p>
        Бүх үндсэн хичээлээ дуусгаад доорх таван хэсгээр төслөө хамгаалаарай.
        Багш таван шалгуураас дор хаяж дөрвийг хангасан гэж үнэлбэл Rainy AI
        Academy төгсөлтийн батламж олгоно.
      </p>
      {msg && <p role="alert">{msg}</p>}
      {d && (
        <>
          <p>
            {d.remaining} хичээл үлдсэн ·{" "}
            {d.live ? "Certifier" : "Туршилт • Имэйл илгээхгүй"}
          </p>
          {marks && (
            <p>
              Оноо {marks.filter(Boolean).length}/5 · {d.feedback}
            </p>
          )}
          <form
            className="stack"
            key={d.work || "draft"}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run("submit", { parts: lessons.map((_, i) => f.get("p" + i)) });
            }}
          >
            {lessons.map(([title, body, example, task], i) => (
              <details key={i} open={!d.remaining && !d.issued}>
                <summary style={{ cursor: "pointer" }}>
                  {i + 1}. {title} {marks && (marks[i] ? "✓" : "· Засах")}
                </summary>
                <p>{body}</p>
                <p>
                  <strong>Жишээ</strong> {example}
                </p>
                <label>
                  {task}
                  {!d.remaining && (
                    <textarea
                      style={{ width: "100%" }}
                      rows={5}
                      name={"p" + i}
                      required
                      minLength={30}
                      maxLength={1200}
                      readOnly={!!d.issued || (!!d.work && !marks)}
                      defaultValue={d.work ? JSON.parse(d.work)[i] : ""}
                    />
                  )}
                </label>
              </details>
            ))}
            {!d.remaining && !d.issued && (!d.work || marks) && (
              <>
                <small>
                  Хэсэг тус бүр 30–1200 тэмдэгт. Багш уншина. Хувийн мэдээлэл
                  бүү оруулаарай.
                </small>
                <button disabled={busy} className="primary">
                  Багшид илгээх
                </button>
              </>
            )}
          </form>
          {d.work && !marks && <p>Багшийн үнэлгээ хүлээж байна.</p>}
          {d.issued && (
            <>
              <h3>Тэнцсэн · Applied AI &amp; Automation</h3>
              {d.demoKey && <p>Туршилтын түлхүүрээр гарын үсэг зурсан.</p>}
              <a href="/api/graduation/download">
                Гарын үсэгтэй батламж татах (.jwt)
              </a>
              <a href={d.link} target="_blank" rel="noreferrer">
                Нэр, имэйлгүй шалгах мэдээлэл
              </a>
              <p>
                {
                  {
                    demo: "Туршилт дууслаа. Гадагш мэдээлэл илгээгүй.",
                    pending: "Хүсэлт боловсруулж байна.",
                    check: "Админ Certifier дээр төлөвийг тулгах шаардлагатай.",
                    issued: "Certifier батламж олгосон.",
                  }[d.delivery]
                }
              </p>
              {(!d.delivery || (d.live && d.delivery === "demo")) &&
                (d.live && !user.verified ? (
                  <p>
                    Имэйлээр авахад Google-ээр баталгаажсан бүртгэл
                    шаардлагатай.
                  </p>
                ) : (
                  <form
                    className="stack"
                    onSubmit={(e) => {
                      e.preventDefault();
                      run("send", { consent: true, live: d.live });
                    }}
                  >
                    <label>
                      <input type="checkbox" required />{" "}
                      {d.live
                        ? user.name +
                          " • " +
                          user.email +
                          " мэдээллээ Certifier-д дамжуулж имэйлээр батламж авахыг зөвшөөрөв."
                        : "Зөвхөн туршилтын хүсэлт ажиллуулна."}
                    </label>
                    <button className="primary" disabled={busy}>
                      {d.live ? "Батламж авах" : "Холболт турших"}
                    </button>
                  </form>
                ))}
            </>
          )}
          {d.queue.map((p) => (
            <Review key={p.id} p={p} run={run} busy={busy} />
          ))}
        </>
      )}
      <button className="soft" disabled={busy} onClick={() => run()}>
        Төлөв шинэчлэх
      </button>
    </section>
  );
}
