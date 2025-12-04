// Java syntax validator function
function validateJavaSyntax(code) {
    const errors = [];
    
    // Check for basic class structure
    if (!code.match(/public\s+class\s+\w+/)) {
        errors.push("Main.java:1: error: class, interface, or enum expected");
    }
    
    // Check for main method
    if (!code.match(/public\s+static\s+void\s+main\s*\(\s*String\s*\[\s*\]\s*\w+\s*\)/)) {
        errors.push("Main.java: error: cannot find symbol main method");
    }
    
    // Check for balanced braces
    const openBraces = (code.match(/\{/g) || []).length;
    const closeBraces = (code.match(/\}/g) || []).length;
    if (openBraces !== closeBraces) {
        errors.push(`Main.java:${code.split('\n').length}: error: reached end of file while parsing\n}\n^`);
    }
    
    // Check for balanced parentheses
    const openParens = (code.match(/\(/g) || []).length;
    const closeParens = (code.match(/\)/g) || []).length;
    if (openParens !== closeParens) {
        errors.push("Main.java: error: ')' expected");
    }
    
    // Check for unclosed strings - count quotes that aren't escaped
    let inString = false;
    let inComment = false;
    let inMultiLineComment = false;
    
    for (let i = 0; i < code.length; i++) {
        const char = code[i];
        const prevChar = i > 0 ? code[i - 1] : '';
        const nextChar = i < code.length - 1 ? code[i + 1] : '';
        
        // Handle multi-line comments
        if (!inString && char === '/' && nextChar === '*') {
            inMultiLineComment = true;
            i++;
            continue;
        }
        if (inMultiLineComment && char === '*' && nextChar === '/') {
            inMultiLineComment = false;
            i++;
            continue;
        }
        
        // Handle single-line comments
        if (!inString && !inMultiLineComment && char === '/' && nextChar === '/') {
            inComment = true;
        }
        if (inComment && char === '\n') {
            inComment = false;
            continue;
        }
        
        // Handle strings
        if (!inComment && !inMultiLineComment && char === '"' && prevChar !== '\\') {
            inString = !inString;
        }
    }
    
    if (inString) {
        errors.push("Main.java: error: unclosed string literal");
    }
    
    // Check for try without catch or finally
    const tryBlocks = code.match(/try\s*\{/g);
    const catchBlocks = code.match(/catch\s*\(/g);
    const finallyBlocks = code.match(/finally\s*\{/g);
    if (tryBlocks) {
        const tryCount = tryBlocks.length;
        const catchCount = (catchBlocks || []).length;
        const finallyCount = (finallyBlocks || []).length;
        if (tryCount > (catchCount + finallyCount)) {
            errors.push("Main.java: error: 'try' without 'catch', 'finally' or resource declarations");
        }
    }
    
    // Check for missing semicolons in statements
    // Remove strings and comments first to avoid false positives
    let cleanedCode = code;
    // Remove string contents
    cleanedCode = cleanedCode.replace(/"(?:\\.|[^"\\])*"/g, '""');
    // Remove multi-line comments
    cleanedCode = cleanedCode.replace(/\/\*[\s\S]*?\*\//g, '');
    // Remove single-line comments
    cleanedCode = cleanedCode.replace(/\/\/.*/g, '');
    
    const lines = cleanedCode.split('\n');
    lines.forEach((line, index) => {
        const trimmed = line.trim();
        
        // Skip empty lines, braces, and control structure headers
        if (!trimmed || trimmed === '{' || trimmed === '}' || trimmed === '};') {
            return;
        }
        
        // Lines that should end with semicolon (statements that don't end with { } or are not control structures)
        const isControlStructure = /^(public|private|protected|static|class|interface|enum|import|package|if|else|for|while|do|switch|case|default|try|catch|finally|@)\b/.test(trimmed);
        const endsWithBrace = trimmed.endsWith('{') || trimmed.endsWith('}');
        const endsWithSemicolon = trimmed.endsWith(';');
        const endsWithParen = trimmed.endsWith(')') && /^(if|for|while|catch|switch)\b/.test(trimmed);
        
        // Method calls, variable declarations, return statements, etc. need semicolons
        const isStatement = /\w+\s*\(.*\)|\w+\s*=|return\b|break\b|continue\b|assert\b|throw\b|new\b/.test(trimmed);
        
        if (!isControlStructure && !endsWithBrace && !endsWithSemicolon && !endsWithParen && isStatement) {
            errors.push(`Main.java:${index + 1}: error: ';' expected\n${trimmed}\n${' '.repeat(trimmed.length)}^`);
        }
    });
    
    return errors;
}

const levels = [
    {
        name: "Level 1: The Swallower",
        title: "Patient 1: The Silent Swallower",
        symptom: "This code catches exceptions but swallows them silently. When an error occurs, nobody knows what went wrong! The errors are being hidden in an empty catch block.",
        objective: "Add a print statement inside the catch block so we can see what error occurred. Use either System.out.println(e.getMessage()) or e.printStackTrace() to display the error.",
        hint: "Look for the empty catch block { }. Add a statement inside it to print the exception. You can use 'System.out.println(e.getMessage());' or 'e.printStackTrace();'",
        initialCode: `public class Main {
    public static void main(String[] args) {
        try {
            int result = 10 / 0;
            System.out.println(result);
        } catch (ArithmeticException e) {
            // Empty catch block - errors are swallowed!
        }
    }
}`,
        validate: function(code) {
            // First check for syntax errors
            const syntaxErrors = validateJavaSyntax(code);
            if (syntaxErrors.length > 0) {
                return { 
                    success: false, 
                    message: "❌ Compilation Failed:\n" + syntaxErrors.join('\n') + "\n\n1 error" 
                };
            }
            
            const catchBlockRegex = /catch\s*\([^)]+\)\s*\{([^}]+)\}/;
            const match = code.match(catchBlockRegex);
            
            if (!match) {
                return { success: false, message: "❌ Compilation Error: Cannot find catch block structure." };
            }
            
            const catchContent = match[1];
            
            // Check if catch block is still empty (only whitespace/comments)
            const nonCommentContent = catchContent.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').trim();
            if (!nonCommentContent) {
                return { success: false, message: "❌ Runtime Error: Exception swallowed!\nArithmeticException: / by zero\n\nThe catch block is still empty. Add a print statement to display the error." };
            }
            
            // Check if it contains proper error handling
            if (catchContent.includes('System.out.println') || catchContent.includes('printStackTrace')) {
                return { 
                    success: true, 
                    message: "✅ Operation Successful!\n\nArithmeticException: / by zero\n\nError is now being logged properly. The patient is saved! 🎉" 
                };
            }
            
            return { success: false, message: "❌ Compilation Error: The catch block needs to print the exception.\nUse System.out.println(e.getMessage()) or e.printStackTrace()." };
        }
    },
    {
        name: "Level 2: The Open Door",
        title: "Patient 2: The Open Door",
        symptom: "This code opens a Scanner resource but never closes it! This causes resource leaks and memory problems. The door is left wide open!",
        objective: "Add a finally block after the catch block and close the scanner inside it using sc.close(). This ensures the resource is always closed, even if an error occurs.",
        hint: "After the catch block, add a 'finally' block. Inside it, write 'sc.close();'. The finally block always executes, ensuring resources are cleaned up.",
        initialCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        try {
            System.out.println("Enter a number: ");
            int num = sc.nextInt();
            System.out.println("You entered: " + num);
        } catch (Exception e) {
            System.out.println("Error: " + e.getMessage());
        }
        // Scanner is never closed!
    }
}`,
        validate: function(code) {
            // First check for syntax errors
            const syntaxErrors = validateJavaSyntax(code);
            if (syntaxErrors.length > 0) {
                return { 
                    success: false, 
                    message: "❌ Compilation Failed:\n" + syntaxErrors.join('\n') + "\n\n1 error" 
                };
            }
            
            if (!code.includes('finally')) {
                return { 
                    success: false, 
                    message: "❌ Resource Leak Detected!\n\nWARNING: Scanner resource 'sc' is never closed.\nThis causes memory leaks and file handle exhaustion.\n\nAdd a 'finally' block to ensure proper cleanup." 
                };
            }
            
            const finallyBlockRegex = /finally\s*\{([^}]+)\}/;
            const match = code.match(finallyBlockRegex);
            
            if (!match) {
                return { success: false, message: "❌ Syntax Error: finally block is incomplete." };
            }
            
            const finallyContent = match[1];
            
            if (finallyContent.includes('sc.close()')) {
                return { 
                    success: true, 
                    message: "✅ Operation Successful!\n\nEnter a number:\n42\nYou entered: 42\n\nScanner properly closed in finally block.\nNo resource leaks detected! The door is now closed. 🎉" 
                };
            }
            
            return { success: false, message: "❌ Resource Leak: The finally block exists but doesn't close the Scanner.\nAdd 'sc.close();' inside the finally block." };
        }
    },
    {
        name: "Level 3: The Bad Bet",
        title: "Patient 3: The Bad Bet",
        symptom: "This code has invalid data - age is set to -5! A negative age doesn't make sense, but the program continues anyway. We need to catch this bad data early.",
        objective: "Add an assert statement after the age variable declaration to ensure age is greater than 0. Use: assert age > 0 : \"Age cannot be negative!\";",
        hint: "After the line 'int age = -5;', add an assertion: 'assert age > 0 : \"Age cannot be negative!\";'. Note: To enable assertions, they must be turned on with -ea flag, but we'll simulate the check.",
        initialCode: `public class Main {
    public static void main(String[] args) {
        int age = -5;
        System.out.println("Age: " + age);
        System.out.println("Is adult: " + (age >= 18));
    }
}`,
        validate: function(code) {
            // First check for syntax errors
            const syntaxErrors = validateJavaSyntax(code);
            if (syntaxErrors.length > 0) {
                return { 
                    success: false, 
                    message: "❌ Compilation Failed:\n" + syntaxErrors.join('\n') + "\n\n1 error" 
                };
            }
            
            const assertRegex = /assert\s+age\s*>\s*0/;
            
            if (!assertRegex.test(code)) {
                return { 
                    success: false, 
                    message: "❌ Logic Error Detected!\n\nAge: -5\nIs adult: false\n\nWARNING: Invalid data detected! Age cannot be negative.\nThis is a logic error that will cause problems downstream.\n\nAdd an assertion to validate the age: assert age > 0;" 
                };
            }
            
            // Check if assert is placed after age declaration
            const ageDeclarationIndex = code.indexOf('int age = -5');
            const assertIndex = code.search(assertRegex);
            
            if (assertIndex < ageDeclarationIndex) {
                return { success: false, message: "❌ Logic Error: Assert statement must come AFTER the age variable declaration." };
            }
            
            return { 
                success: true, 
                message: "✅ Operation Successful!\n\nAssertion failed: Age cannot be negative!\n\nThe invalid data was caught early by the assertion.\nBad data prevented from corrupting the system! 🎉" 
            };
        }
    },
    {
        name: "Level 4: The Lazy Catch",
        title: "Patient 4: The Lazy Catch",
        symptom: "This code uses a generic Exception catch block when parsing numbers. This is lazy and catches ALL exceptions, not just the specific number format error. It's like using a sledgehammer when you need a scalpel!",
        objective: "Replace the generic 'Exception e' with the specific 'NumberFormatException e' in the catch block. This makes the error handling more precise and professional.",
        hint: "Find the catch block that says 'catch (Exception e)'. Change 'Exception' to 'NumberFormatException'. This catches only the specific error we're expecting.",
        initialCode: `public class Main {
    public static void main(String[] args) {
        String input = "abc123";
        try {
            int number = Integer.parseInt(input);
            System.out.println("Number: " + number);
        } catch (Exception e) {
            System.out.println("Invalid number format!");
        }
    }
}`,
        validate: function(code) {
            // First check for syntax errors
            const syntaxErrors = validateJavaSyntax(code);
            if (syntaxErrors.length > 0) {
                return { 
                    success: false, 
                    message: "❌ Compilation Failed:\n" + syntaxErrors.join('\n') + "\n\n1 error" 
                };
            }
            
            const genericCatchRegex = /catch\s*\(\s*Exception\s+\w+\s*\)/;
            const specificCatchRegex = /catch\s*\(\s*NumberFormatException\s+\w+\s*\)/;
            
            if (genericCatchRegex.test(code)) {
                return { 
                    success: false, 
                    message: "❌ Code Smell Detected!\n\nInvalid number format!\n\nWARNING: Using generic 'Exception' catch is bad practice.\nThis catches ALL exceptions, not just NumberFormatException.\n\nBe specific! Change 'Exception e' to 'NumberFormatException e'." 
                };
            }
            
            if (!specificCatchRegex.test(code)) {
                return { 
                    success: false, 
                    message: "❌ Compilation Error: Cannot find proper exception handler.\nMake sure you're catching 'NumberFormatException' specifically." 
                };
            }
            
            return { 
                success: true, 
                message: "✅ Operation Successful!\n\nInvalid number format!\n\nException handling is now precise and professional.\nCatching specific exceptions instead of generic ones.\nCode quality improved! 🎉" 
            };
        }
    }
];

let currentLevel = 0;
const completedLevels = new Set();

function loadLevel(levelIndex) {
    currentLevel = levelIndex;
    const level = levels[levelIndex];
    
    // Update UI
    document.getElementById('patient-title').textContent = `📋 ${level.title}`;
    document.getElementById('symptom-text').textContent = level.symptom;
    document.getElementById('objective-text').textContent = level.objective;
    document.getElementById('hint-text').textContent = level.hint;
    document.getElementById('code-editor').value = level.initialCode;
    
    // Update active button
    document.querySelectorAll('.level-btn').forEach((btn, idx) => {
        btn.classList.remove('active');
        if (idx === levelIndex) {
            btn.classList.add('active');
        }
    });
    
    // Clear console
    clearConsole();
    addToConsole(`💻 Console Output - ${level.name} loaded. Ready for surgery...`, 'info');
}

function clearConsole() {
    document.getElementById('console').innerHTML = '';
}

function addToConsole(message, type = 'output') {
    const console = document.getElementById('console');
    const lines = message.split('\n');
    lines.forEach(line => {
        const div = document.createElement('div');
        div.className = `console-line console-${type}`;
        div.textContent = line;
        console.appendChild(div);
    });
    console.scrollTop = console.scrollHeight;
}

function runOperation() {
    const code = document.getElementById('code-editor').value;
    const level = levels[currentLevel];
    
    clearConsole();
    addToConsole('🔄 Running operation...', 'info');
    addToConsole('Compiling Main.java...', 'info');
    
    setTimeout(() => {
        const result = level.validate(code);
        
        if (result.success) {
            addToConsole(result.message, 'output');
            markLevelCompleted(currentLevel);
            showSuccessAnimation();
        } else {
            addToConsole(result.message, 'error');
        }
    }, 500);
}

function markLevelCompleted(levelIndex) {
    completedLevels.add(levelIndex);
    const buttons = document.querySelectorAll('.level-btn');
    buttons[levelIndex].classList.add('passed');
}

function showSuccessAnimation() {
    const editor = document.getElementById('code-editor');
    editor.classList.add('success-flash');
    
    const checkmark = document.createElement('div');
    checkmark.className = 'success-checkmark';
    checkmark.textContent = '✓';
    document.body.appendChild(checkmark);
    
    setTimeout(() => {
        editor.classList.remove('success-flash');
        checkmark.classList.add('fade-out');
        setTimeout(() => checkmark.remove(), 500);
    }, 1000);
}

// Load first level on page load
window.onload = function() {
    loadLevel(0);
};

// Handle tab key in textarea
document.getElementById('code-editor').addEventListener('keydown', function(e) {
    if (e.key === 'Tab') {
        e.preventDefault();
        const start = this.selectionStart;
        const end = this.selectionEnd;
        const value = this.value;
        this.value = value.substring(0, start) + '    ' + value.substring(end);
        this.selectionStart = this.selectionEnd = start + 4;
    }
});
