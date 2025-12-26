let pyodideReadyPromise = null;
let pyodide = null;

// Initialize Pyodide
export const initPython = async () => {
    if (pyodideReadyPromise) return pyodideReadyPromise;

    pyodideReadyPromise = (async () => {
        try {
            console.log("Loading Pyodide...");
            // We need to load the script first
            if (!window.loadPyodide) {
                const script = document.createElement('script');
                script.src = 'https://cdn.jsdelivr.net/pyodide/v0.25.0/full/pyodide.js';
                document.body.appendChild(script);
                await new Promise(resolve => script.onload = resolve);
            }
            
            pyodide = await window.loadPyodide();
            console.log("Pyodide Loaded");
            return pyodide;
        } catch (e) {
            console.error("Failed to load Pyodide", e);
            throw e;
        }
    })();

    return pyodideReadyPromise;
};

// Execute Python Code
export const executePython = async (code, context) => {
    if (!pyodide) {
        await initPython();
    }

    try {
        // Expose context to Python global scope
        // We need to be careful with types. Pyodide converts JS objects to proxies.
        
        // 1. Register globals
        const globals = pyodide.toPy(context); 
        pyodide.globals.set("context", globals);

        // 2. Wrap code in a function to allow "return"
        // Python's exec() doesn't return value easily, so we wrap in a function
        const wrappedCode = `
import json
import js
from pyodide.ffi import to_js

def _scripthor_handler(context):
    try:
        # User code starts
${code.split('\n').map(line => '        ' + line).join('\n')}
        # User code ends
    except Exception as e:
        return {"error": str(e)}

_result = _scripthor_handler(context)
_result
`;
        
        // 3. Run
        const resultProxy = await pyodide.runPythonAsync(wrappedCode);
        
        // 4. Convert back to JS using to_js
        // We need to handle the proxy conversion carefully
        const result = resultProxy.toJs({dict_converter: Object.fromEntries, list_converter: Array.from});
        
        globals.destroy(); // Cleanup
        resultProxy.destroy();

        return result;

    } catch (e) {
        console.error("Python Execution Error", e);
        return { error: e.message };
    }
};
