export function meta() {
  return [
    { title: "Main" },
    { name: "description", content: "Main viewport test page" },
  ];
}

export default function Main() {
  return (
    <>
      {/* Reset any body margins for this page */}
      <style>{`
        body {
          margin: 0 !important;
          padding: 0 !important;
          overflow: hidden !important;
        }
      `}</style>
      <div
        style={{
          width: "100dvw",
          height: "100dvh",
          boxSizing: "border-box",
          border: "5px solid red",
          margin: 0,
          padding: 0,
          overflow: "hidden",
          position: "fixed",
          top: 0,
          left: 0,
          background: "white",
        }}
      />
    </>
  );
}