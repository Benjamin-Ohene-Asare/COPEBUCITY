
import React from "react";
import "./PastoralHistory.css";

import first from "../../assets/first.png";
import second from "../../assets/second.jpeg";
import third from "../../assets/third.jpeg";

const pastors = [
  {
    id: 1,
    name: "Ps. Joseph K. Amesinu",
    wife: "Mrs. Juan Ella Amesinu",
    years: "2014 – 2019",
    children: 4,
    image: first,
  },
  {
    id: 2,
    name: "Ps. John Inusah Aturi",
    wife: "Mrs. Margaret Aturi",
    years: "2019 – 2025",
    children: 4,
    image: second,
  },
  {
    id: 3,
    name: "Ps. George Arthur",
    wife: "Mrs. Janet K. Arthur",
    years: "2025 – Present",
    children: 4,
    image: third,
  },
];

const PastoralHistory = () => {
  return (
    <section className="pastoral-history">
      <div className="pastoral-history-container">

        <div className="pastoral-history-heading">
          <span>OUR JOURNEY OF LEADERSHIP</span>
          <h2>
            Pastoral <strong>History</strong>
          </h2>
          <p>
            Honouring the ministers and their families
            who have faithfully served and guided
            Ebukrom District.
          </p>
        </div>

        <div className="pastoral-history-grid">
          {pastors.map((pastor) => (
            <article
              className="pastoral-card"
              key={pastor.id}
            >
              <div className="pastoral-card-image">
                <img
                  src={pastor.image}
                  alt={`${pastor.name} and ${pastor.wife}`}
                  loading="lazy"
                />
                <span className="pastoral-years">
                  {pastor.years}
                </span>
              </div>

              <div className="pastoral-card-content">
                <span className="pastoral-label">
                  DISTRICT PASTOR
                </span>

                <h3>{pastor.name}</h3>
                <p className="pastoral-wife">
                  {pastor.wife}
                </p>

                <div className="pastoral-divider" />

                <p className="pastoral-children">
                  <strong>{pastor.children}</strong>
                  <span>Children</span>
                </p>
              </div>
            </article>
          ))}
        </div>

      </div>
    </section>
  );
};

export default PastoralHistory;
