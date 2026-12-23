// Puzzles for the Daily bug.
//
// Every puzzle has exactly one line with the bug. `bug` is that line, counted from 1.
// Saved attempts refer to puzzles by id, so never reuse, rename or renumber an id.
// To retire a puzzle, keep it here and add more after it instead.
//
// The list is checked when the server starts (validatePuzzles below), so a typo fails loudly.

const P = (id, file, bug, hint, answer, code) => ({ id, file, bug, hint, answer, code })

const javascript = [
  P('js-01', 'total.js', 3,
    'How many prices are in the list?',
    'The list ends at index 2, but i <= 3 also reads index 3. Use i < prices.length.',
    `const prices = [5, 10, 15]
let sum = 0
for (let i = 0; i <= 3; i++) {
  sum += prices[i]
}`),
  P('js-02', 'login.js', 3,
    'Is role being checked or changed?',
    'A single = sets role to "admin", so everyone gets in. Use === to compare.',
    `let role = 'guest'

if (role = 'admin') {
  console.log('Welcome, admin')
}`),
  P('js-03', 'user.js', 2,
    'Is the response ready on the next line?',
    'fetch returns a promise, so res has no json() method yet. Write await fetch(...).',
    `async function getName(id) {
  const res = fetch('/api/users/' + id)
  const user = await res.json()
  return user.name
}`),
  P('js-04', 'double.js', 3,
    'What does the arrow function give back?',
    'With curly braces the function returns nothing, so you get undefined three times. Write return n * 2.',
    `const nums = [1, 2, 3]
const doubled = nums.map((n) => {
  n * 2
})
console.log(doubled)`),
  P('js-05', 'timers.js', 1,
    'How many copies of i do the callbacks share?',
    'var makes one i for the whole loop, so every callback prints 3. Use let i.',
    `for (var i = 0; i < 3; i++) {
  setTimeout(() => {
    console.log(i)
  }, 100)
}`),
  P('js-06', 'cart.js', 3,
    'What type is an input’s value?',
    'qty is text, so + joins them into "210" instead of adding. Use Number(qty) + price.',
    `const qty = input.value
const price = 10
const total = qty + price
show(total)`),
  P('js-07', 'scores.js', 2,
    'How does sort compare numbers by default?',
    'sort() compares items as text, so 100 comes before 25. Use scores.sort((a, b) => a - b).',
    `const scores = [10, 9, 100, 25]
scores.sort()
console.log(scores[0])`),
  P('js-08', 'same.js', 4,
    'What does === compare for objects?',
    '=== checks whether both are the same object, not whether they look alike. Compare a.id === b.id.',
    `const a = { id: 1 }
const b = { id: 1 }

if (a === b) {
  console.log('Same user')
}`),
  P('js-09', 'last.js', 2,
    'What is the index of the last item?',
    'Indexes start at 0, so items.length is one past the end and gives undefined. Use items.length - 1.',
    `const items = ['a', 'b', 'c']
const last = items[items.length]
console.log(last)`),
  P('js-10', 'saved.js', 2,
    'What type does localStorage give back?',
    'localStorage stores text, so user is a string with no name. Use JSON.parse(saved).',
    `const saved = localStorage.user
const user = saved
console.log(user.name)`),
  P('js-11', 'numbers.js', 2,
    'What else does map pass to parseInt?',
    'map also passes the index, which parseInt reads as the base, giving [1, NaN, NaN]. Use input.map(Number).',
    `const input = ['1', '2', '3']
const nums = input.map(parseInt)
console.log(nums)`),
  P('js-12', 'money.js', 3,
    'Print total and look closely.',
    'Decimals are stored inexactly, so total is 0.30000000000000004. Compare with Math.abs(total - 0.3) < 1e-9.',
    `const total = 0.1 + 0.2

if (total === 0.3) {
  console.log('Exact!')
}`),
  P('js-13', 'name.js', 2,
    'Does toUpperCase change name?',
    'Strings never change in place; toUpperCase returns a new one. Write name = name.toUpperCase().',
    `let name = 'ada'
name.toUpperCase()
console.log(name)`),
  P('js-14', 'key.js', 3,
    'Is key read as a variable here?',
    'user.key looks for a property called "key". Use user[key] to read the name.',
    `const user = { name: 'Sam' }
const key = 'name'
console.log(user.key)`),
]

const react = [
  P('react-01', 'Counter.jsx', 5,
    'When does add run?',
    'add() runs on every render, not on click. Pass the function itself: onClick={add}.',
    `const [n, setN] = useState(0)
const add = () => setN(n + 1)

return (
  <button onClick={add()}>
    {n}
  </button>
)`),
  P('react-02', 'Cart.jsx', 4,
    'Is next really a new list?',
    'next is the same array, so React sees no change and doesn’t re-render. Copy it first: [...items].',
    `const [items, setItems] = useState([])

const add = (item) => {
  const next = items
  next.push(item)
  setItems(next)
}`),
  P('react-03', 'Hello.jsx', 3,
    'What happens after state is set?',
    'Setting state while rendering starts another render, forever. Show user.name directly instead.',
    `function Hello({ user }) {
  const [name, setName] = useState('')
  setName(user.name)

  return <h1>Hi {name}</h1>
}`),
  P('react-04', 'List.jsx', 3,
    'How does React tell the items apart?',
    'Every item in a list needs a key so React can track it. Write <li key={t.id}>.',
    `function List({ todos }) {
  return todos.map((t) => (
    <li>{t.text}</li>
  ))
}`),
  P('react-05', 'Name.jsx', 4,
    'What happens when you type in the box?',
    'value without onChange makes the input read-only. Add onChange={(e) => setName(e.target.value)}.',
    `const [name, setName] = useState('')

return (
  <input value={name} />
)`),
  P('react-06', 'User.jsx', 5,
    'How often does this effect run?',
    'With no dependency list the effect runs after every render, and setUser causes another one. End with }, []).',
    `const [user, setUser] = useState(null)

useEffect(() => {
  getUser().then(setUser)
})`),
  P('react-07', 'Cart.jsx', 4,
    'What shows when the cart is empty?',
    'When items.length is 0, React prints 0 on the page. Use items.length > 0 && <Badge />.',
    `function Cart({ items }) {
  return (
    <div>
      {items.length && <Badge />}
    </div>
  )
}`),
  P('react-08', 'Me.jsx', 1,
    'What does an async function return?',
    'An effect can’t be async because it would return a promise instead of a cleanup. Define an async function inside and call it.',
    `useEffect(async () => {
  const res = await fetch('/api/me')
  setUser(await res.json())
}, [])`),
  P('react-09', 'Steps.jsx', 5,
    'What is step right after setStep?',
    'step keeps its old value until the next render. Check step + 1 === 3 instead.',
    `const [step, setStep] = useState(1)

const next = () => {
  setStep(step + 1)
  if (step === 3) finish()
}`),
  P('react-10', 'Avatar.jsx', 2,
    'Whose object is user?',
    'Props are read-only, and this changes the parent’s object. Use const name = user.name.trim().',
    `function Avatar({ user }) {
  user.name = user.name.trim()
  return <p>{user.name}</p>
}`),
  P('react-11', 'Save.jsx', 3,
    'Is "false" true or false?',
    'Any text, even "false", turns the attribute on, so the button is disabled. Use disabled={false}.',
    `function Save() {
  return (
    <button disabled="false">
      Save
    </button>
  )
}`),
  P('react-12', 'Clicks.jsx', 1,
    'Does changing a ref re-render the page?',
    'Changing a ref never re-renders, so the number on screen never updates. Use useState for values you show.',
    `const clicks = useRef(0)

const click = () => {
  clicks.current++
}

return <p>{clicks.current} clicks</p>`),
  P('react-13', 'Users.jsx', 4,
    'What does the map callback return?',
    'Inside curly braces nothing is returned, so the list is empty. Write return <li ...>, or use ( ) instead of { }.',
    `return (
  <ul>
    {users.map((u) => {
      <li key={u.id}>{u.name}</li>
    })}
  </ul>
)`),
  P('react-14', 'Profile.jsx', 5,
    'What happens when userId changes?',
    'The effect only runs once, so a new userId keeps showing the old profile. List it: }, [userId]).',
    `function Profile({ userId }) {
  const [user, setUser] = useState(null)
  useEffect(() => {
    getUser(userId).then(setUser)
  }, [])
  return <h1>{user?.name}</h1>
}`),
]

const python = [
  P('py-01', 'average.py', 4,
    'What is total after the loop ends?',
    'total is replaced each time, so only the last score is kept. Use total += score.',
    `scores = [70, 85, 90]
total = 0
for score in scores:
    total = score
average = total / len(scores)
print(average)`),
  P('py-02', 'items.py', 1,
    'When is the empty list created?',
    'The default list is made once and shared by every call. Use items=None and create the list inside.',
    `def add_item(item, items=[]):
    items.append(item)
    return items

print(add_item('pen'))
print(add_item('book'))`),
  P('py-03', 'countdown.py', 4,
    'Does n ever get smaller?',
    'n - 1 is worked out but never stored, so the loop never ends. Use n -= 1.',
    `def countdown(n):
    while n > 0:
        print(n)
        n - 1
    print('Go!')`),
  P('py-04', 'vote.py', 2,
    'What happens when age is exactly 18?',
    '> leaves out 18-year-olds. Use age >= 18.',
    `age = int(input('Age: '))
if age > 18:
    print('You can vote')`),
  P('py-05', 'score.py', 3,
    'Can text and a number be added?',
    'You can’t add a number to text, so this raises TypeError. Use an f-string: f"{name} scored {score}".',
    `name = 'Ada'
score = 42
print(name + ' scored ' + score)`),
  P('py-06', 'sum.py', 2,
    'How often does total go back to 0?',
    'total is reset on every pass, so only the last number is kept. Set total = 0 before the loop.',
    `for n in range(3):
    total = 0
    total += n
print(total)`),
  P('py-07', 'one_to_ten.py', 2,
    'Does range include its end number?',
    'range stops before its end, so 10 is never printed. Use range(1, 11).',
    `def print_1_to_10():
    for i in range(1, 10):
        print(i)`),
  P('py-08', 'copy.py', 2,
    'Is copy a new list?',
    'copy is the same list as original, so original changes too. Use copy = original.copy().',
    `original = [1, 2, 3]
copy = original
copy.append(4)
print(original)`),
  P('py-09', 'counts.py', 3,
    'What is counts["a"] the first time?',
    'A word that isn’t in counts yet raises KeyError. Use counts[word] = counts.get(word, 0) + 1.',
    `counts = {}
for word in ['a', 'b', 'a']:
    counts[word] += 1
print(counts)`),
  P('py-10', 'even.py', 5,
    'How many numbers are checked?',
    'return False is inside the loop, so only the first number is checked. Move it after the loop.',
    `def has_even(nums):
    for n in nums:
        if n % 2 == 0:
            return True
        return False`),
  P('py-11', 'greet.py', 2,
    'Is {name} filled in?',
    'Without f in front, {name} is printed as it is. Write f\'Hello, {name}!\'.',
    `name = input('Name: ')
greeting = 'Hello, {name}!'
print(greeting)`),
  P('py-12', 'lowest.py', 2,
    'What does sort() return?',
    'sort() sorts in place and returns None, so scores becomes None. Call scores.sort() on its own, or use sorted(scores).',
    `scores = [3, 1, 2]
scores = scores.sort()
print(scores[0])`),
  P('py-13', 'counter.py', 4,
    'Which count does the function change?',
    'Assigning makes count local, so reading it first raises UnboundLocalError. Add global count, or pass the value in and return it.',
    `count = 0

def add():
    count += 1

add()`),
  P('py-14', 'colors.py', 1,
    'Is colors a tuple?',
    '(\'red\') is just a string, so the loop prints each letter. Add a comma: (\'red\',).',
    `colors = ('red')
for c in colors:
    print(c)`),
]

const java = [
  P('java-01', 'Login.java', 3,
    'What does == compare for objects?',
    '== checks whether both are the same object, not the same text. Use role.equals("admin").',
    `String role = scanner.next();

if (role == "admin") {
    System.out.println("Welcome");
}`),
  P('java-02', 'Average.java', 3,
    'What is 7 / 2 with whole numbers?',
    'Dividing two ints drops the decimal, so this gives 3.0. Use (double) total / count.',
    `int total = 7;
int count = 2;
double average = total / count;
System.out.println(average);`),
  P('java-03', 'Sum.java', 2,
    'Where does the loop end?',
    'The ; after the loop ends it early, so the block runs once. Remove that semicolon.',
    `int sum = 0;
for (int i = 0; i < 5; i++);
{
    sum += 10;
}
System.out.println(sum);`),
  P('java-04', 'Print.java', 2,
    'What is the last valid index?',
    'i <= nums.length reads one past the end and throws. Use i < nums.length.',
    `int[] nums = {4, 8, 15};
for (int i = 0; i <= nums.length; i++) {
    System.out.println(nums[i]);
}`),
  P('java-05', 'Initial.java', 3,
    'Which index is the first letter?',
    'Indexes start at 0, so charAt(1) is the second letter. Use charAt(0).',
    `String name = "Ada";
if (name.length() > 0) {
    char first = name.charAt(1);
    System.out.println(first);
}`),
  P('java-06', 'Empty.java', 2,
    'What happens when s is null?',
    'If s is null, s.isEmpty() throws before the null check runs. Check s == null first.',
    `String s = readLine();
if (s.isEmpty() || s == null) {
    System.out.println("Empty");
}`),
  P('java-07', 'Upper.java', 2,
    'Does toUpperCase change name?',
    'Strings never change; toUpperCase returns a new one. Write name = name.toUpperCase();',
    `String name = "ada";
name.toUpperCase();
System.out.println(name);`),
  P('java-08', 'Compare.java', 3,
    'What does == compare for Integer objects?',
    '== compares the objects, not their values, and big numbers are separate objects. Use a.equals(b).',
    `Integer a = 1000;
Integer b = 1000;
System.out.println(a == b);`),
  P('java-09', 'User.java', 4,
    'Which name is being set?',
    'name = name assigns the parameter to itself, so the field stays null. Write this.name = name;',
    `class User {
    String name;
    User(String name) {
        name = name;
    }
}`),
  P('java-10', 'Clean.java', 3,
    'Can a list change while a for-each loop reads it?',
    'Removing items during a for-each loop throws ConcurrentModificationException. Use list.removeIf(String::isEmpty).',
    `for (String s : list) {
    if (s.isEmpty()) {
        list.remove(s);
    }
}`),
  P('java-11', 'Grade.java', 2,
    'Is "A" a char?',
    '"A" is a String but grade is a char, so this doesn’t compile. Use single quotes: \'A\'.',
    `char grade = 'A';
if (grade == "A") {
    System.out.println("Top mark");
}`),
  P('java-12', 'Loop.java', 4,
    'Does i ever reach 5?',
    'i goes down, so it never reaches 5 and the loop never ends. Use i++.',
    `int i = 0;
while (i < 5) {
    System.out.println(i);
    i--;
}`),
  P('java-13', 'Dice.java', 2,
    'What does the cast apply to?',
    'The cast runs first and turns Math.random() into 0, so dice is always 1. Write (int) (Math.random() * 6) + 1.',
    `// a number from 1 to 6
int dice = (int) Math.random() * 6 + 1;
System.out.println(dice);`),
  P('java-14', 'Sorted.java', 3,
    'What does printing an array show?',
    'Printing an array shows its type and address, not the numbers. Use Arrays.toString(nums).',
    `int[] nums = {3, 1, 2};
Arrays.sort(nums);
System.out.println(nums);`),
]

const node = [
  P('node-01', 'server.js', 7,
    'In what order does Express run things?',
    'The JSON parser is added after the route, so req.body is undefined. Move it above app.post.',
    `const app = express()

app.post('/login', (req, res) => {
  res.send(req.body.email)
})

app.use(express.json())
app.listen(3000)`),
  P('node-02', 'profile.js', 4,
    'What runs after the 404 is sent?',
    'The code carries on and sends a second response, which throws. Put return before it.',
    `app.get('/me', async (req, res) => {
  const user = await findUser(req)
  if (!user) {
    res.status(404).send('No user')
  }
  res.json(user)
})`),
  P('node-03', 'read.js', 7,
    'Has the file been read by then?',
    'This line runs before the file is ready, so it prints undefined. Use text inside the callback.',
    `const fs = require('fs')

let text
fs.readFile('a.txt', (err, data) => {
  text = String(data)
})
console.log(text)`),
  P('node-04', 'posts.js', 2,
    'What does Post.find() give back?',
    'find() returns a query, not the posts. Make the handler async and write await Post.find().',
    `app.get('/posts', (req, res) => {
  const posts = Post.find()
  res.json(posts)
})`),
  P('node-05', 'data.js', 3,
    'Print file. Is the path right?',
    '__dirname has no slash at the end, so the path is wrong. Use path.join(__dirname, "data.json").',
    `const fs = require('fs')

const file = __dirname + 'data.json'
const text = fs.readFileSync(file)`),
  P('node-06', 'search.js', 3,
    'Where do ?q= values live?',
    '?q= values are in req.query, not req.params. Use req.query.q.',
    `// GET /search?q=react
app.get('/search', (req, res) => {
  const term = req.params.q
  res.json(search(term))
})`),
  P('node-07', 'add.js', 5,
    'What does require() return here?',
    'Reassigning exports doesn’t change what require() returns. Write module.exports = add.',
    `function add(a, b) {
  return a + b
}

exports = add`),
  P('node-08', 'index.js', 5,
    'When is .env loaded?',
    'dotenv runs after PORT is read, so PORT is undefined. Call require("dotenv").config() first.',
    `const express = require('express')
const app = express()

app.listen(process.env.PORT)
require('dotenv').config()`),
  P('node-09', 'events.js', 4,
    'Is anyone listening yet?',
    'emit runs listeners straight away, and none is attached yet. Call bus.on before bus.emit.',
    `const EventEmitter = require('events')
const bus = new EventEmitter()

bus.emit('ready')
bus.on('ready', () => console.log('Hi'))`),
  P('node-10', 'items.js', 3,
    'What type is req.params.id?',
    'Route params are always text, so 2 === "2" is false. Use Number(req.params.id).',
    `app.get('/items/:id', (req, res) => {
  const item = items.find(
    (i) => i.id === req.params.id
  )
  res.json(item)
})`),
  P('node-11', 'login.js', 1,
    'What does bcrypt.compare return?',
    'compare returns a promise, which is always truthy, so any password works. Write await bcrypt.compare(...).',
    `const ok = bcrypt.compare(pass, hash)
if (ok) {
  login(user)
}`),
  P('node-12', 'cookie.js', 3,
    'What unit is maxAge in?',
    'maxAge is in milliseconds, so this cookie lasts about 10 minutes. Multiply by 1000.',
    `res.cookie('token', token, {
  httpOnly: true,
  maxAge: 7 * 24 * 60 * 60,
})`),
  P('node-13', 'shout.js', 2,
    'What type does readFileSync return?',
    'Without an encoding you get a Buffer, which has no toUpperCase. Pass "utf8" as the second argument.',
    `const fs = require('fs')
const text = fs.readFileSync('a.txt')
console.log(text.toUpperCase())`),
  P('node-14', 'save.js', 3,
    'Does forEach wait for async work?',
    'forEach doesn’t wait, so "Saved" is sent before anything is saved. Use await Promise.all(items.map(...)).',
    `app.post('/save', async (req, res) => {
  const { items } = req.body
  items.forEach(async (item) => {
    await Item.create(item)
  })
  res.send('Saved')
})`),
]

const htmlcss = [
  P('web-01', 'menu.css', 2,
    'Which layout uses justify-content?',
    'justify-content does nothing in a block layout. Use display: flex.',
    `.menu {
  display: block;
  justify-content: center;
  gap: 16px;
}`),
  P('web-02', 'team.html', 2,
    'How does an image find its file?',
    'Images use src, not href, so nothing loads. Use src="team.jpg".',
    `<a href="about.html">About</a>
<img href="team.jpg" alt="Our team">
<p>Meet the team.</p>`),
  P('web-03', 'badge.css', 3,
    'Ten of what?',
    'A length needs a unit, so the browser ignores this line. Use top: 10px.',
    `.badge {
  position: absolute;
  top: 10;
  right: 10px;
}`),
  P('web-04', 'card.css', 3,
    'Which value sets the left and right margins?',
    'In margin: auto 0, auto sets the top and bottom. Use margin: 0 auto to center it sideways.',
    `.card {
  width: 300px;
  margin: auto 0;
}`),
  P('web-05', 'popup.css', 2,
    'Does z-index work on any element?',
    'z-index does nothing on an element that isn’t positioned. Add position: relative to .popup.',
    `.popup {
  z-index: 10;
}
.header {
  position: relative;
  z-index: 5;
}`),
  P('web-06', 'join.html', 3,
    'What does this button do when pressed?',
    'type="button" never submits the form. Use type="submit", or leave the type out.',
    `<form>
  <input type="email" name="email">
  <button type="button">Join</button>
</form>`),
  P('web-07', 'title.css', 1,
    'This should style class="title". Does it?',
    'Without a dot, title looks for a <title> element. Write .title to match class="title".',
    `title {
  font-size: 32px;
}`),
  P('web-08', 'nav.css', 2,
    'Is that a CSS comment?',
    'CSS has no // comments, so this line and the next are ignored. Use /* main menu */.',
    `.nav {
  // main menu
  display: flex;
  gap: 12px;
}`),
  P('web-09', 'menu.html', 3,
    'What may a <ul> hold?',
    'A <ul> can only hold <li> items. Wrap the link: <li><a href="/about">About</a></li>.',
    `<ul>
  <li>Home</li>
  <a href="/about">About</a>
</ul>`),
  P('web-10', 'link.css', 2,
    'How does CSS know it’s a colour code?',
    'Hex colours need a # in front, so this line is ignored. Use #0066cc.',
    `.link {
  color: 0066cc;
  text-decoration: none;
}`),
  P('web-11', 'grid.css', 3,
    'How are grid sizes separated?',
    'Grid sizes are separated by spaces, not commas, so this line is ignored. Use 1fr 1fr.',
    `.grid {
  display: grid;
  grid-template-columns: 1fr, 1fr;
}`),
  P('web-12', 'index.html', 2,
    'Does the button exist when app.js runs?',
    'The script runs before the button is on the page. Add defer to the script tag.',
    `<head>
  <script src="app.js"></script>
</head>
<body>
  <button id="go">Go</button>
</body>`),
  P('web-13', 'phone.css', 1,
    'How is a media condition written?',
    'The condition needs brackets, so this rule is ignored. Write @media (max-width: 600px).',
    `@media max-width: 600px {
  .menu {
    display: none;
  }
}`),
  P('web-14', 'home.html', 1,
    'Do the opening and closing tags match?',
    'The heading opens with <h1> but closes with </h2>. Close it with </h1>.',
    `<h1>Welcome</h2>
<p>Glad you’re here.</p>
<p>Pick a language.</p>`),
]

// Keys match User.selectedLanguage in lowercase. MERN has no list of its own (see utils/dailyBug.js).
const PUZZLES = { javascript, react, python, java, 'node.js': node, htmlcss }

const MAX_LINE_LENGTH = 40

// Throws with every problem found, so a broken puzzle stops the server instead of reaching users
function validatePuzzles(puzzles) {
  const problems = []
  const seen = new Set()
  for (const [language, list] of Object.entries(puzzles)) {
    if (!Array.isArray(list) || list.length === 0) {
      problems.push(`${language} has no puzzles`)
      continue
    }
    for (const puzzle of list) {
      const { id, file, bug, hint, answer, code } = puzzle
      const where = `${language}/${id}`
      if (typeof id !== 'string' || !id) problems.push(`${where}: missing id`)
      else if (seen.has(id)) problems.push(`${where}: id is used twice`)
      seen.add(id)
      for (const [name, value] of Object.entries({ file, hint, answer, code })) {
        if (typeof value !== 'string' || !value.trim()) problems.push(`${where}: missing ${name}`)
      }
      if (typeof code !== 'string') continue
      const lines = code.split('\n')
      if (lines.length < 3 || lines.length > 8) problems.push(`${where}: has ${lines.length} lines, needs 3 to 8`)
      lines.forEach((line, index) => {
        if (line.length > MAX_LINE_LENGTH) problems.push(`${where}: line ${index + 1} is longer than ${MAX_LINE_LENGTH} characters`)
      })
      if (!Number.isInteger(bug) || bug < 1 || bug > lines.length) problems.push(`${where}: bug line ${bug} is outside the code`)
      else if (!lines[bug - 1].trim()) problems.push(`${where}: bug line ${bug} is blank`)
    }
  }
  if (problems.length) throw new Error(`Daily bug puzzles are invalid:\n${problems.join('\n')}`)
}

validatePuzzles(PUZZLES)

module.exports = { PUZZLES, validatePuzzles }
