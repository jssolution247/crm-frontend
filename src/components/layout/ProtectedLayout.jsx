import React from "react";
import Header from "./Header";
import FloatingChatButton from "../FloatingChatButton";
// Sidebar import removed since we're removing the sidebar completely

const ProtectedLayout = ({ children, showNavbar }) => {
  return (
    <div className="d-flex" style={{ height: '100vh' }}>
      {/* Sidebar removed completely as per user request */ }
      <div className="d-flex flex-column flex-grow-1">
        <Header showNavbar={showNavbar} />
        <div className="flex-grow-1 overflow-auto p-3">
          {children}
        </div>
        <FloatingChatButton />
      </div>
    </div>
  );
};

export default ProtectedLayout;