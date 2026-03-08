import { useState } from "react";
import LatestImageViewer from "../components/LatestImageViewer";

export default function LiveViewPage() {
  const [userId, setUserId] = useState("a0975671396@gmail.com");

  return (
    <div className="page">
      <div className="container">
        <div className="panel">
          <label className="label">User ID</label>
          <input
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="input"
            placeholder="Enter userId"
          />
        </div>

        <LatestImageViewer userId={userId} />
      </div>
    </div>
  );
}