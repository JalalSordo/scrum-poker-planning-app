import { useEffect, useMemo, useState } from "react";
import { Link, Route, Routes, useNavigate, useParams } from "react-router-dom";
import logoUrl from "./assets/ntt-data.png";

type Role = "Scrum Master" | "Backend Developer" | "Frontend Developer" | "Tester";

type UserProfile = {
  id: string;
  name: string;
  role: Role;
};

type Participant = UserProfile & {
  vote: string | null;
};

type RoomState = {
  ticket: string;
  participants: Participant[];
  reveal: boolean;
};

const roles: Role[] = ["Scrum Master", "Backend Developer", "Frontend Developer", "Tester"];
const deck = ["0", "1", "2", "3", "5", "8", "13", "21", "34", "55", "89", "?", "break"];
const cookieKey = "sp_user";

function createId() {
  return Math.random().toString(36).slice(2, 10);
}

function createRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

function readProfile(): UserProfile | null {
  if (typeof document === "undefined") return null;
  const value = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${cookieKey}=`))
    ?.split("=")[1];
  if (!value) return null;
  try {
    return JSON.parse(decodeURIComponent(value)) as UserProfile;
  } catch {
    return null;
  }
}

function writeProfile(profile: UserProfile) {
  if (typeof document === "undefined") return;
  const payload = encodeURIComponent(JSON.stringify(profile));
  document.cookie = `${cookieKey}=${payload}; path=/; max-age=31536000; samesite=lax`;
}

function loadRoom(roomId: string): RoomState {
  if (typeof localStorage === "undefined") {
    return { ticket: "", participants: [], reveal: false };
  }
  const raw = localStorage.getItem(`room:${roomId}`);
  if (!raw) {
    return { ticket: "", participants: [], reveal: false };
  }
  try {
    const parsed = JSON.parse(raw) as RoomState;
    return {
      ticket: parsed.ticket ?? "",
      participants: parsed.participants ?? [],
      reveal: Boolean(parsed.reveal),
    };
  } catch {
    return { ticket: "", participants: [], reveal: false };
  }
}

function saveRoom(roomId: string, state: RoomState) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(`room:${roomId}`, JSON.stringify(state));
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<StartPage />} />
      <Route path="/room/:roomId" element={<RoomPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

function StartPage() {
  const navigate = useNavigate();
  const profile = readProfile();
  const [name, setName] = useState(profile?.name ?? "");
  const [ticket, setTicket] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const handleStart = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedTicket = ticket.trim();
    if (!trimmedName || !trimmedTicket) {
      setNotice("Add your name and a ticket before creating the room.");
      return;
    }

    const roomId = createRoomCode();
    const nextProfile: UserProfile = {
      id: profile?.id ?? createId(),
      name: trimmedName,
      role: "Scrum Master",
    };
    writeProfile(nextProfile);
    const initialRoom: RoomState = {
      ticket: trimmedTicket,
      participants: [{ ...nextProfile, vote: null }],
      reveal: false,
    };
    saveRoom(roomId, initialRoom);
    navigate(`/room/${roomId}`);
  };

  const handleJoin = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedCode = joinCode.trim().toUpperCase();
    if (!trimmedCode) {
      setNotice("Paste a room code to join.");
      return;
    }
    navigate(`/room/${trimmedCode}`);
  };

  return (
    <div className="page">
      <header className="page-header">
        <div className="brand">
          <img src={logoUrl} alt="NTT DATA logo" />
        </div>
        <p className="eyebrow">Scrum Poker</p>
        <h1>Start a planning session fast.</h1>
        <p className="muted">
          Scrum Masters create the room, add the ticket, and share the link. Developers join and
          vote.
        </p>
      </header>

      <div className="grid">
        <section className="card">
          <h2>Start a session</h2>
          <form onSubmit={handleStart} className="stack">
            <label>
              Your name
              <input value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label>
              Ticket number
              <input
                placeholder="RS-156"
                value={ticket}
                onChange={(event) => setTicket(event.target.value)}
              />
            </label>
            <button className="primary" type="submit">
              Create room
            </button>
          </form>
        </section>

        <section className="card subtle">
          <h2>Join a room</h2>
          <form onSubmit={handleJoin} className="stack">
            <label>
              Room code
              <input
                placeholder="6-letter code"
                value={joinCode}
                onChange={(event) => setJoinCode(event.target.value)}
              />
            </label>
            <button className="ghost" type="submit">
              Join room
            </button>
          </form>
          <p className="muted small">
            Or open a shared link like <code>/room/ABC123</code>.
          </p>
        </section>
      </div>

      {notice ? <p className="notice">{notice}</p> : null}
    </div>
  );
}

function RoomPage() {
  const { roomId } = useParams();
  const [room, setRoom] = useState<RoomState | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("Backend Developer");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!roomId) return;
    const loadedRoom = loadRoom(roomId);
    setRoom(loadedRoom);
    const storedProfile = readProfile();
    if (storedProfile) {
      setProfile(storedProfile);
      setName(storedProfile.name);
      setRole(storedProfile.role);
    }
  }, [roomId]);

  useEffect(() => {
    if (!roomId || !room) return;
    saveRoom(roomId, room);
  }, [room, roomId]);

  useEffect(() => {
    if (!profile || !roomId) return;
    setRoom((current) => {
      if (!current) return current;
      const existing = current.participants.find((participant) => participant.id === profile.id);
      if (!existing) {
        return {
          ...current,
          participants: [...current.participants, { ...profile, vote: null }],
        };
      }
      if (existing.name === profile.name && existing.role === profile.role) {
        return current;
      }
      return {
        ...current,
        participants: current.participants.map((participant) =>
          participant.id === profile.id ? { ...participant, ...profile } : participant
        ),
      };
    });
  }, [profile, roomId]);

  if (!roomId) {
    return (
      <div className="page">
        <p className="muted">Missing room code.</p>
        <Link to="/">Go back</Link>
      </div>
    );
  }

  const isScrumMaster = profile?.role === "Scrum Master";
  const currentParticipant = room?.participants.find((person) => person.id === profile?.id);

  const stats = useMemo(() => {
    if (!room) return { average: "--", min: "--", max: "--" };
    const numericVotes = room.participants
      .map((participant) => Number(participant.vote))
      .filter((vote) => Number.isFinite(vote));
    if (numericVotes.length === 0) {
      return { average: "--", min: "--", max: "--" };
    }
    const sum = numericVotes.reduce((acc, value) => acc + value, 0);
    const average = (sum / numericVotes.length).toFixed(1);
    return {
      average,
      min: Math.min(...numericVotes).toString(),
      max: Math.max(...numericVotes).toString(),
    };
  }, [room]);

  const handleJoin = () => {
    if (!room) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setNotice("Add your name to join.");
      return;
    }
    setNotice(null);

    const nextProfile: UserProfile = {
      id: profile?.id ?? createId(),
      name: trimmedName,
      role,
    };
    writeProfile(nextProfile);
    setProfile(nextProfile);

    const existing = room.participants.find((participant) => participant.id === nextProfile.id);
    if (existing) {
      setRoom({
        ...room,
        participants: room.participants.map((participant) =>
          participant.id === nextProfile.id ? { ...participant, ...nextProfile } : participant
        ),
      });
    } else {
      setRoom({
        ...room,
        participants: [...room.participants, { ...nextProfile, vote: null }],
      });
    }
  };

  const handleVote = (value: string) => {
    if (!room) return;
    if (!currentParticipant) {
      setNotice("Join the room before voting.");
      return;
    }
    setNotice(null);
    setRoom({
      ...room,
      participants: room.participants.map((participant) =>
        participant.id === currentParticipant.id ? { ...participant, vote: value } : participant
      ),
    });
  };

  const handleReveal = () => {
    if (!room) return;
    if (!isScrumMaster) {
      setNotice("Only the Scrum Master can reveal votes.");
      return;
    }
    setNotice(null);
    setRoom({ ...room, reveal: !room.reveal });
  };

  const handleNewRound = () => {
    if (!room) return;
    if (!isScrumMaster) {
      setNotice("Only the Scrum Master can start a new round.");
      return;
    }
    setNotice(null);
    setRoom({
      ...room,
      reveal: false,
      participants: room.participants.map((participant) => ({ ...participant, vote: null })),
    });
  };

  const handleCopyLink = async () => {
    const link = `${window.location.origin}/room/${roomId}`;
    try {
      await navigator.clipboard.writeText(link);
      setNotice("Invite link copied.");
    } catch {
      setNotice(`Copy this link: ${link}`);
    }
  };

  return (
    <div className="page">
      <header className="room-header">
        <div>
          <div className="brand">
            <img src={logoUrl} alt="NTT DATA logo" />
          </div>
          <p className="eyebrow">Room {roomId}</p>
          <h1>{room?.ticket ? `Ticket ${room.ticket}` : "Ticket not set"}</h1>
          <p className="muted">Share this room with your team.</p>
        </div>
        <div className="room-actions">
          <button className="ghost" onClick={handleCopyLink} type="button">
            Copy invite link
          </button>
          {isScrumMaster ? (
            <button className="primary" onClick={handleReveal} type="button">
              {room?.reveal ? "Hide votes" : "Reveal votes"}
            </button>
          ) : null}
        </div>
      </header>

      <div className="grid wide">
        <section className="card">
          <h2>Ticket</h2>
          <div className="stack">
            <label>
              Ticket number
              <input
                value={room?.ticket ?? ""}
                onChange={(event) =>
                  room && setRoom({ ...room, ticket: event.target.value })
                }
                disabled={!isScrumMaster}
              />
            </label>
            {!isScrumMaster ? (
              <p className="muted small">Only the Scrum Master can edit the ticket.</p>
            ) : null}
          </div>
        </section>

        <section className="card">
          <h2>Your details</h2>
          <div className="stack">
            <label>
              Your name
              <input value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label>
              Role
              <select value={role} onChange={(event) => setRole(event.target.value as Role)}>
                {roles.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <button className="primary" onClick={handleJoin} type="button">
              {currentParticipant ? "Update profile" : "Join room"}
            </button>
          </div>
        </section>

        <section className="card">
          <h2>Participants</h2>
          <ul className="list">
            {room?.participants.map((participant) => {
              const isYou = participant.id === profile?.id;
              const status = room.reveal
                ? participant.vote ?? "-"
                : participant.vote
                  ? "Ready"
                  : "Waiting";
              return (
                <li key={participant.id} className={isYou ? "list-item active" : "list-item"}>
                  <div>
                    <p className="list-title">
                      {participant.name}
                      {isYou ? <span className="badge">You</span> : null}
                    </p>
                    <p className="muted small">{participant.role}</p>
                  </div>
                  <span className={room.reveal ? "pill reveal" : "pill"}>{status}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card">
          <h2>Estimation</h2>
          <div className="deck">
            {deck.map((value) => (
              <button
                key={value}
                className={currentParticipant?.vote === value ? "vote-card selected" : "vote-card"}
                onClick={() => handleVote(value)}
                type="button"
              >
                {value}
              </button>
            ))}
          </div>
          <div className="stats">
            <div>
              <p className="label">Average</p>
              <p className="stat">{stats.average}</p>
            </div>
            <div>
              <p className="label">Min</p>
              <p className="stat">{stats.min}</p>
            </div>
            <div>
              <p className="label">Max</p>
              <p className="stat">{stats.max}</p>
            </div>
          </div>
          {isScrumMaster ? (
            <button className="ghost" onClick={handleNewRound} type="button">
              Start new round
            </button>
          ) : null}
        </section>
      </div>

      {notice ? <p className="notice">{notice}</p> : null}
    </div>
  );
}

function NotFound() {
  return (
    <div className="page">
      <p className="muted">That page does not exist.</p>
      <Link to="/">Return home</Link>
    </div>
  );
}
