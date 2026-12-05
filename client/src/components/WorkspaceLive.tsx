
import { useEffect, useState } from "react";
import { socket, connectSocket, disconnectSocket } from "../services/socket";

type ChatMessage = {
  userId: string;
  userName: string;
  message: string;
  timestamp: string;
};

type Activity = {
  message: string;
  timestamp: string;
};

export default function WorkspaceLive() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const handleConnect = () => setConnected(true);
    const handleDisconnect = () => setConnected(false);

    const handleActivity = (data: { message: string }) => {
      setActivities((prev) => [
        { message: data.message, timestamp: new Date().toISOString() },
        ...prev,
      ]);
    };

    const handleTaskActivity = (data: Activity) => {
      setActivities((prev) => [data, ...prev]);
    };

    const handleChatMessage = (data: ChatMessage) => {
      setMessages((prev) => [...prev, data]);
    };

    connectSocket();

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("activity:connected", handleActivity);
    socket.on("activity:update", handleTaskActivity);
    socket.on("chat:message", handleChatMessage);

    setConnected(socket.connected);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("activity:connected", handleActivity);
      socket.off("activity:update", handleTaskActivity);
      socket.off("chat:message", handleChatMessage);
      disconnectSocket();
    };
  }, []);

  const sendMessage = () => {
    const message = input.trim();

    if (!message || !connected) return;

    socket.emit("chat:send", { message });
    setInput("");
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900">
          Workspace Live
        </h1>
        <p className="mt-2 text-slate-600">
          Real-time workspace activity and team communication.
        </p>
      </div>

      <div className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
        <span
          className={`h-3 w-3 rounded-full ${
            connected ? "bg-emerald-500" : "bg-red-500"
          }`}
        />
        <div>
          <p className="font-semibold text-slate-900">
            {connected ? "All systems operational" : "Connection lost"}
          </p>
          <p className="text-sm text-slate-600">
            {connected
              ? "Connected to the live workspace."
              : "Trying to reconnect to the server."}
          </p>
        </div>
        <span
          className={`ml-auto rounded-full px-4 py-2 text-sm font-semibold ${
            connected
              ? "bg-emerald-100 text-emerald-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          {connected ? "ONLINE" : "OFFLINE"}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="flex min-h-[450px] flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Live Activity Feed
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Real-time workspace updates
            </p>
          </div>

          <div className="mb-4 rounded-lg bg-slate-50 p-3">
            <p className="text-sm text-slate-700">
              Connection Status:{" "}
              <span
                className={`font-semibold ${
                  connected ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {connected ? "Connected" : "Disconnected"}
              </span>
            </p>
          </div>

          <div className="flex-1 overflow-y-auto">
            {activities.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center">
                <p className="font-medium text-slate-700">
                  No activity yet
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  Workspace updates will appear here in real time.
                </p>
              </div>
            ) : (
              activities.map((activity, index) => (
                <div
                  key={index}
                  className="mb-3 rounded-lg border border-slate-200 bg-white p-4"
                >
                  <p className="font-medium text-slate-800">
                    {activity.message}
                  </p>
                  <small className="mt-2 block text-slate-500">
                    {new Date(activity.timestamp).toLocaleTimeString()}
                  </small>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="flex min-h-[450px] flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Workspace Chat
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Chat with connected workspace members
            </p>
          </div>

          <div className="mb-4 flex-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4">
            {messages.length === 0 ? (
              <div className="flex h-full min-h-[250px] items-center justify-center text-center">
                <div>
                  <p className="font-medium text-slate-700">
                    No messages yet
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    Start a conversation with your workspace.
                  </p>
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={index}
                  className="mb-4 rounded-xl border border-blue-100 bg-white p-3 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm text-blue-700">
                      {message.userName}
                    </strong>
                    <small className="text-slate-500">
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </small>
                  </div>
                  <p className="mt-2 break-words text-slate-800">
                    {message.message}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="flex gap-2">
            <input
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") sendMessage();
              }}
              placeholder="Type a workspace message..."
            />

            <button
              type="button"
              onClick={sendMessage}
              disabled={!connected || !input.trim()}
              className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
            >
              Send
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
