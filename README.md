# password-checker
### Video Demo:  
https://www.youtube.com/watch?v=8zBRlEtTam4

### Description:
A Flask-based password strength checker that evaluates passwords entirely on the client side using JavaScript and zxcvbn. Passwords are never stored or transmitted, and only non-sensitive analysis results are used to display strength, crack-time estimates, and improvement suggestions.

This project is intentionally privacy-first: all analysis (pattern-aware scoring and breach checks) is done in the browser. The Flask backend only serves the static pages and does not receive, store, or log passwords or hashes.

#### Files & What They Do:

`templates/layout.html` contains the basic HTML layout for every page: `<head>` (CSS, fonts, JS scripts), a site footer, and a `{% block main %}` placeholder that `index.html` and `result.html` fill.

`templates/index.html` is the input page containing the password `form`. Features an accessible toggle to show/hide password. `method = "GET"` or `"POST"` is explicitly avoided so that nothing sensitive is sent to the server. 

`templates/result.html` is the result display page. It reads a safe result object from `sessionStorage`, calculates strength, estimated guess time, warnings, suggestions, and immediately clears the data upon redirecting back to `index.html`. If the page is visited directly, it also redirects back to the index.

`app.py`, which handles the backend itself, is very simple:
```python
from flask import Flask, render_template

app = Flask(__name__)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/result")
def result():
    return render_template("result.html")
```
Its only purpose is to redirect users between `index.html` and `result.html` back and forth. No requests are called so as not to store any sensitive data on the server.

`static/styles.css` contains the styling for website elements.

`static/scripts.js` contains the core logic:
- Calls `zxcvbn()` in the browser to calculate scores, guesses, estimated guess times, and feedback. This gives more realistic estimates than pure password entropy formulas.
- Checks the password against Pwned Password API using k-anonymity, which hashes the password using SHA-1 locally, and sends only the first 5 hex characters of the hash. The plaintext password itself is then cleared.
- Builds a `safe` object containing only statistics, stores it in `sessionStorage` (as the data is stored for only one session, and is deleted when the browser is closed), and redirects to `/result`.
- Displays the statistic on `/result` and removes the stored object upon redirecting back to index.

`requirements.txt` lists the external packages required for the script to run.

`LICENSE` contains the project license.

### Credits:
https://github.com/dropbox/zxcvbn - Password strength estimator

https://haveibeenpwned.com/Passwords - Pwned Password API

https://getbootstrap.com/ - UI 

https://fontawesome.com/ - Icons

### License
MIT