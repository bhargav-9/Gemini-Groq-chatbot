import { useState } from "react";
import Login from "./components/login";
import ChatWindow from "./components/ChatWindow";
import { clearMessages } from "./store/chatStore";
import { clearTokens } from "./utils/api";

function App(): JSX.Element {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem("access_token"));
  const [loginNotice, setLoginNotice] = useState("");

  const signOut = (notice = "") => {
    clearTokens();
    clearMessages();
    setLoginNotice(notice);
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return <Login notice={loginNotice} onLoginSuccess={() => setIsAuthenticated(true)} />;
  }
  return (
    <ChatWindow
      onLogout={() => signOut()}
      onSessionExpired={() => signOut("Your login expired. Log in again to keep chatting.")}
    />
  );
}

export default App;
