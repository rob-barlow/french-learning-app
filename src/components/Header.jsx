import AuthStatus from './AuthStatus.jsx';

export default function Header({ auth }) {
  return (
    <header className="top">
      <h1>
        Verbes <span style={{ color: 'var(--mute)', fontWeight: 400 }}>· French verb flashcards</span>
      </h1>
      <AuthStatus auth={auth} />
    </header>
  );
}
