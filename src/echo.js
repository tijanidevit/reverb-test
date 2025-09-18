import Echo from "laravel-echo";
import Pusher from "pusher-js";

window.Pusher = Pusher;

const echo = new Echo({
  broadcaster: "reverb",
  key: process.env.REACT_APP_REVERB_APP_KEY,
  wsHost: process.env.REACT_APP_REVERB_HOST || window.location.hostname,
  wsPort: parseInt(process.env.REACT_APP_REVERB_PORT || "443"),
  wssPort: parseInt(process.env.REACT_APP_REVERB_PORT || "443"),
  forceTLS: false, //process.env.REACT_APP_REVERB_FALSE_TLS !== "true",
  enabledTransports: ["ws", "wss"],
  authEndpoint: process.env.REACT_APP_AUTH_URL,
  auth: {
    headers: {
      Authorization: `Bearer ${process.env.REACT_APP_API_TOKEN}`,
      Accept: "application/json",
    },
  },
});

// const echo = (window.Echo = new Echo({
//   broadcaster: "reverb",
//   key: process.env.REACT_APP_REVERB_APP_KEY,
//   wsHost: process.env.REACT_APP_REVERB_HOST,
//   wsPort: process.env.REACT_APP_REVERB_PORT ?? 80,
//   wssPort: process.env.REACT_APP_REVERB_PORT ?? 443,
//   forceTLS: true,
//   enabledTransports: ["ws", "wss"],
// }));

// Debug connection
echo.connector.pusher.connection.bind("state_change", (states) =>
  console.log("🔌 Connection state:", states)
);
echo.connector.pusher.bind("pusher:subscription_succeeded", (data) =>
  console.log("✅ Subscribed to channel:", data)
);
echo.connector.pusher.bind("pusher:subscription_error", (err) =>
  console.error("❌ Subscription error:", err)
);

window.Echo = echo;
export default echo;
