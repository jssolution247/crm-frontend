import React from "react";
import NavigationBar from "../components/layout/NavigationBar";

const ProtectedLayout = ({ children, showNavbar = true }) => {
  return (
    <div>
      {showNavbar && <NavigationBar />}
      <main>{children}</main>
    </div>
  );
};

export default ProtectedLayout;
