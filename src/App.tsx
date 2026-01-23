import { useMemo, useRef, useState } from "react";

type Participant = {
  id: number;
  name: string;
  vote: string | null;
};

const deck = ["0", "1", "2", "3", "5", "8", "13", "21", "34", "55", "89", "?", "break"];

const starterParticipants: Participant[] = [
  { id: 1, name: "Ava", vote: null },
  { id: 2, name: "Mason", vote: null },
  { id: 3, name: "Priya", vote: null },
];

function randomRoomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  return Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join(
    ""
  );
}

export default function App() {
  const [roomName, setRoomName] = useState("Sprint 24 Planning");
  const [roomCode, setRoomCode] = useState("SP24");
  const [storyTitle, setStoryTitle] = useState("As a user, I can export sprint metrics");
  const [storyNotes, setStoryNotes] = useState(
    "Include velocity trend, cycle time, and export to CSV. Target delivery this sprint."
  );
  const [participants, setParticipants] = useState<Participant[]>(starterParticipants);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [userName, setUserName] = useState("");
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [revealVotes, setRevealVotes] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const nextIdRef = useRef(4);

  const stats = useMemo(() => {
    const numericVotes = participants
      .map((participant) => (participant.vote ? Number(participant.vote) : NaN))
      .filter((value) => Number.isFinite(value));

    if (numericVotes.length === 0) {
      return { average: "--", spread: "--" };
    }

    const sum = numericVotes.reduce((acc, value) => acc + value, 0);
    const average = (sum / numericVotes.length).toFixed(1);
    const spread = `${Math.min(...numericVotes)} - ${Math.max(...numericVotes)}`;
    return { average, spread };
  }, [participants]);

  const readyCount = participants.filter((participant) => participant.vote).length;

  const handleJoin = () => {
    const trimmed = userName.trim();
    if (!trimmed) {
      setNotice("Add your name to join the room.");
      return;
    }

    setNotice(null);
    if (currentUserId) {
      setParticipants((prev) =>
        prev.map((participant) =>
          participant.id === currentUserId ? { ...participant, name: trimmed } : participant
        )
      );
      return;
    }

    const newParticipant = {
      id: nextIdRef.current,
      name: trimmed,
      vote: null,
    };
    nextIdRef.current += 1;
    setParticipants((prev) => [...prev, newParticipant]);
    setCurrentUserId(newParticipant.id);
  };

  const handleSelect = (card: string) => {
    if (!currentUserId) {
      setNotice("Join the room to cast a vote.");
      return;
    }

    setNotice(null);
    setSelectedCard(card);
    setParticipants((prev) =>
      prev.map((participant) =>
        participant.id === currentUserId ? { ...participant, vote: card } : participant
      )
    );
  };

  const handleNewRound = () => {
    setRevealVotes(false);
    setSelectedCard(null);
    setParticipants((prev) => prev.map((participant) => ({ ...participant, vote: null })));
  };

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">Scrum Poker Planning</p>
          <h1>Align the team in minutes, not meetings.</h1>
          <p className="lede">
            Lightweight planning poker for quick estimates. No backend required, everything happens
            right here.
          </p>
        </div>
        <div className="hero-card">
          <div>
            <span className="label">Room</span>
            <h2>{roomName}</h2>
            <p className="muted">Code: {roomCode}</p>
          </div>
          <div className="hero-actions">
            <button className="primary" onClick={() => setRoomCode(randomRoomCode())}>
              New Code
            </button>
            <button className="ghost" onClick={() => setRevealVotes((prev) => !prev)}>
              {revealVotes ? "Hide Votes" : "Reveal Votes"}
            </button>
          </div>
        </div>
      </header>

      <main className="content-grid">
        <section className="panel">
          <div className="panel-header">
            <h3>Room setup</h3>
            <span className="chip">{readyCount}/{participants.length} ready</span>
          </div>
          <div className="field-grid">
            <label>
              Room name
              <input value={roomName} onChange={(event) => setRoomName(event.target.value)} />
            </label>
            <label>
              Room code
              <input value={roomCode} onChange={(event) => setRoomCode(event.target.value)} />
            </label>
            <label>
              Your name
              <input
                value={userName}
                onChange={(event) => setUserName(event.target.value)}
                placeholder="Add your display name"
              />
            </label>
          </div>
          <div className="panel-actions">
            <button className="primary" onClick={handleJoin}>
              {currentUserId ? "Update name" : "Join room"}
            </button>
            <button className="ghost" onClick={handleNewRound}>
              Start new round
            </button>
          </div>
          {notice ? <p className="notice">{notice}</p> : null}
        </section>

        <section className="panel story">
          <div className="panel-header">
            <h3>Story in focus</h3>
            <span className="chip subtle">Sprint 24</span>
          </div>
          <label>
            Story title
            <input value={storyTitle} onChange={(event) => setStoryTitle(event.target.value)} />
          </label>
          <label>
            Notes
            <textarea
              rows={5}
              value={storyNotes}
              onChange={(event) => setStoryNotes(event.target.value)}
            />
          </label>
          <div className="stats">
            <div>
              <p className="label">Average</p>
              <p className="stat">{stats.average}</p>
            </div>
            <div>
              <p className="label">Spread</p>
              <p className="stat">{stats.spread}</p>
            </div>
          </div>
        </section>

        <section className="panel participants">
          <div className="panel-header">
            <h3>Participants</h3>
            <span className="chip">{participants.length} in room</span>
          </div>
          <ul>
            {participants.map((participant) => {
              const isCurrent = participant.id === currentUserId;
              const voteLabel = revealVotes
                ? participant.vote ?? "-"
                : participant.vote
                  ? "Ready"
                  : "Waiting";
              return (
                <li key={participant.id} className={isCurrent ? "active" : undefined}>
                  <div>
                    <p className="participant-name">
                      {participant.name}
                      {isCurrent ? <span className="mini-tag">You</span> : null}
                    </p>
                    <p className="muted small">Estimates pending</p>
                  </div>
                  <span className={`vote-chip ${revealVotes ? "reveal" : "hidden"}`}>
                    {voteLabel}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </main>

      <section className="deck">
        <div className="deck-header">
          <h3>Pick your estimate</h3>
          <p className="muted">Tap a card to cast your vote.</p>
        </div>
        <div className="deck-grid">
          {deck.map((card) => (
            <button
              key={card}
              className={`card ${selectedCard === card ? "selected" : ""}`}
              onClick={() => handleSelect(card)}
            >
              <span>{card}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
