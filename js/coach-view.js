"use strict";

/* ------------------------------------------------------------------
   coach-view.js: tränarens sida ("Mina evenemang")

   Visar den inloggade tränarens egna kommande träningar.
   Filtreringen görs med tränarens id:
   - getCoachId() i roles.js ger id:t, till exempel "TR-02"
   - getUpcomingActivitiesByCoach() i activities.js hämtar träningarna

   Tränaren kan:
   - se alla sina kommande träningar
   - se antal anmälda
   - se antal betalda
   - se hur många platser som är lediga
   - klicka på "Deltagare" för att se namn och betalstatus
------------------------------------------------------------------- */

// Visar deltagarna för en träning och om de har betalat
async function showCoachTrainingParticipants(activity) {
  const body = document.getElementById("coach-body");

  // Ta bort tidigare deltagarlista
  const oldBox = document.getElementById("coach-participants");
  if (oldBox !== null) {
    oldBox.remove();
  }

  const participants = await getActivityParticipants(activity);

  const box = document.createElement("div");
  box.id = "coach-participants";

  const title = document.createElement("h3");
  title.textContent = "Deltagare: " + activity.namn;

  box.append(title);

  if (participants.length === 0) {
    const p = document.createElement("p");
    p.textContent = "Ingen är anmäld.";
    box.append(p);

    body.append(box);
    return;
  }

  const table = document.createElement("table");
  table.className = "data";

  const head = table.createTHead().insertRow();

  ["Namn", "Betalning"].forEach(function (text) {
    const th = document.createElement("th");
    th.textContent = text;
    head.append(th);
  });

  const tbody = table.createTBody();

  for (let i = 0; i < participants.length; i++) {
    const member = participants[i];
    const paid = await isParticipantPaid(activity, member);

    const row = tbody.insertRow();
    row.className = paid ? "paid" : "unpaid";

    row.insertCell().textContent =
      member.fornamn +
      " " +
      member.efternamn +
      " (" +
      member.medlemsnummer +
      ")";

    row.insertCell().textContent = paid ? "Betald" : "Obetald";
  }

  box.append(table);
  body.append(box);
}

// Lägger till en cell med text i en tabellrad
function addCell(row, text) {
  const cell = row.insertCell();
  cell.textContent = text;
}

// Ritar upp hela tränarsidan
async function renderCoachView() {
  const view = document.getElementById("mina-evenemang");

  // Gör ingenting om sidan saknas eller om användaren inte är tränare
  if (view === null || isCoach() === false) {
    return;
  }

  const message = document.getElementById("coach-message");
  const body = document.getElementById("coach-body");

  try {
    const coachId = getCoachId();

    if (coachId === null) {
      message.textContent = "Tränar-id saknas. Logga ut och logga in igen.";
      message.hidden = false;
      return;
    }

    // Hämta tränaren och tränarens kommande träningar
    const coach = await getCoachById(coachId);
    const list = await getUpcomingActivitiesByCoach(coachId);

    message.hidden = true;

    // Visa tränarinformation
    const info = document.getElementById("coach-info");

    if (coach !== null) {
      info.textContent =
        "Tränare: " +
        coach.namn +
        " (" +
        coach.tranare_id +
        "), lag: " +
        coach.lag;
    } else {
      info.textContent = "Tränare " + coachId;
    }

    // Töm innehållet först
    body.replaceChildren();

    if (list.length === 0) {
      body.textContent = "Inga kommande träningar.";
      return;
    }

    // Skapa tabellen
    const wrap = document.createElement("div");
    wrap.className = "table-wrap";

    const table = document.createElement("table");
    table.className = "data";

    // Rubriker
    const headRow = table.createTHead().insertRow();

    const headings = ["När", "Plats", "Anmälda", "Betalda", ""];

    for (let i = 0; i < headings.length; i++) {
      const th = document.createElement("th");
      th.textContent = headings[i];
      headRow.append(th);
    }

    const tbody = table.createTBody();

    // Visa alla träningar
    for (let i = 0; i < list.length; i++) {
      const activity = list[i];

      const participants = await getActivityParticipants(activity);

      let paidCount = 0;

      for (let j = 0; j < participants.length; j++) {
        if (await isParticipantPaid(activity, participants[j])) {
          paidCount++;
        }
      }

      const row = tbody.insertRow();

      addCell(
        row,
        activity.veckodag.slice(0, 3) +
          " " +
          formatDate(activity.datum) +
          " kl. " +
          activity.tid,
      );

      addCell(row, activity.plats);

      // Visar antal anmälda och lediga platser
      addCell(
        row,
        participants.length +
          " av " +
          activity.max_deltagare +
          " (" +
          (activity.max_deltagare - participants.length) +
          " lediga)",
      );

      addCell(row, paidCount + " av " + participants.length);

      // Knapp för att visa deltagare
      const detailsCell = row.insertCell();

      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn-ghost";
      button.textContent = "Deltagare";

      button.addEventListener("click", async function () {
        await showCoachTrainingParticipants(activity);
      });

      detailsCell.append(button);
    }

    wrap.append(table);
    body.append(wrap);
  } catch (error) {
    message.textContent = "Kunde inte läsa träningsschemat: " + error.message;

    message.hidden = false;
  }
}
