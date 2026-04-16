import Editor from "@monaco-editor/react";

function EditorComponent({ code, setCode, language }) {
  return (
    <div className="editor-shell">
      <Editor
        height="460px"
        theme="vs-dark"
        language={language}
        value={code}
        onChange={(value) => setCode(value || "")}
        options={{
          minimap: { enabled: false },
          fontSize: 15,
          scrollBeyondLastLine: false,
          padding: { top: 18 },
          roundedSelection: true,
          automaticLayout: true,
        }}
      />
    </div>
  );
}

export default EditorComponent;
