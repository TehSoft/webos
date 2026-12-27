/*
 * Small, allow-listed expression parser shared by TehScript and the calculator.
 * It intentionally does not use eval() or the Function constructor.
 */
function evaluateSafeExpression(source, variables = {}) {
    const input = String(source);
    const tokens = [];
    let index = 0;

    while (index < input.length) {
        const rest = input.slice(index);
        const char = input[index];

        if (/\s/.test(char)) {
            index++;
            continue;
        }

        if (char === '"' || char === "'") {
            const quote = char;
            const start = index++;
            let escaped = false;
            while (index < input.length) {
                const current = input[index++];
                if (escaped) {
                    escaped = false;
                } else if (current === '\\') {
                    escaped = true;
                } else if (current === quote) {
                    break;
                }
            }
            if (input[index - 1] !== quote || escaped) {
                throw new Error('Lezáratlan szöveges érték.');
            }
            const raw = input.slice(start, index);
            let value;
            if (quote === '"') {
                try {
                    value = JSON.parse(raw);
                } catch {
                    throw new Error('Hibás szöveges érték.');
                }
            } else {
                // Single-quoted strings use the same common escapes as double quotes.
                value = raw.slice(1, -1).replace(/\\([\\'"nrt])/g, (_, escapedChar) => {
                    const escapes = { n: '\n', r: '\r', t: '\t', '\\': '\\', "'": "'", '"': '"' };
                    return escapes[escapedChar];
                });
            }
            tokens.push({ type: 'literal', value });
            continue;
        }

        const number = rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
        if (number) {
            tokens.push({ type: 'literal', value: Number(number[0]) });
            index += number[0].length;
            continue;
        }

        const identifier = rest.match(/^[A-Za-z_][A-Za-z0-9_]*/);
        if (identifier) {
            tokens.push({ type: 'identifier', value: identifier[0] });
            index += identifier[0].length;
            continue;
        }

        const operator = ['===', '!==', '>=', '<=', '==', '!=', '&&', '||', '**']
            .find(candidate => rest.startsWith(candidate));
        if (operator) {
            tokens.push({ type: 'operator', value: operator });
            index += operator.length;
            continue;
        }

        if ('+-*/%()!,<>'.includes(char)) {
            tokens.push({ type: 'operator', value: char });
            index++;
            continue;
        }

        throw new Error(`Érvénytelen karakter a kifejezésben: "${char}"`);
    }

    tokens.push({ type: 'eof', value: '' });
    let cursor = 0;
    const peek = () => tokens[cursor];
    const take = () => tokens[cursor++];
    const match = (...values) => values.includes(peek().value);
    const expect = value => {
        if (!match(value)) throw new Error(`Hiányzó "${value}" a kifejezésben.`);
        return take();
    };

    const toNumber = value => {
        if (typeof value !== 'number' && typeof value !== 'string') {
            throw new Error('A művelethez szám szükséges.');
        }
        const result = Number(value);
        if (!Number.isFinite(result)) throw new Error('A művelet eredménye nem érvényes szám.');
        return result;
    };

    function parsePrimary() {
        const token = take();

        if (token.type === 'literal') return token.value;

        if (token.value === '(') {
            const value = parseOr();
            expect(')');
            return value;
        }

        if (token.type === 'identifier') {
            if (token.value === 'true') return true;
            if (token.value === 'false') return false;

            if (match('(')) {
                if (token.value !== 'random') {
                    throw new Error(`Ismeretlen függvény: "${token.value}"`);
                }
                take();
                const min = toNumber(parseOr());
                expect(',');
                const max = toNumber(parseOr());
                expect(')');
                if (min > max) throw new Error('A random() minimuma nem lehet nagyobb a maximumánál.');
                const low = Math.ceil(min);
                const high = Math.floor(max);
                if (low > high) throw new Error('A random() tartománya nem tartalmaz egész számot.');
                return Math.floor(Math.random() * (high - low + 1)) + low;
            }

            if (Object.prototype.hasOwnProperty.call(variables, token.value)) {
                return variables[token.value];
            }
            throw new Error(`Ismeretlen változó: "${token.value}"`);
        }

        throw new Error('Hiányzó érték a kifejezésben.');
    }

    function parseUnary() {
        if (match('!', '-', '+')) {
            const operator = take().value;
            const value = parseUnary();
            if (operator === '!') return !value;
            const number = toNumber(value);
            return operator === '-' ? -number : number;
        }
        return parsePower();
    }

    function parsePower() {
        let value = parsePrimary();
        if (match('**')) {
            take();
            value = toNumber(value) ** toNumber(parseUnary());
        }
        return value;
    }

    function parseMultiplicative() {
        let value = parseUnary();
        while (match('*', '/', '%')) {
            const operator = take().value;
            const right = toNumber(parseUnary());
            const left = toNumber(value);
            if ((operator === '/' || operator === '%') && right === 0) {
                throw new Error('Nullával nem lehet osztani.');
            }
            value = operator === '*' ? left * right : operator === '/' ? left / right : left % right;
        }
        return value;
    }

    function parseAdditive() {
        let value = parseMultiplicative();
        while (match('+', '-')) {
            const operator = take().value;
            const right = parseMultiplicative();
            if (operator === '+' && (typeof value === 'string' || typeof right === 'string')) {
                value = String(value) + String(right);
            } else {
                const leftNumber = toNumber(value);
                const rightNumber = toNumber(right);
                value = operator === '+' ? leftNumber + rightNumber : leftNumber - rightNumber;
            }
        }
        return value;
    }

    function parseComparison() {
        let value = parseAdditive();
        while (match('>', '>=', '<', '<=')) {
            const operator = take().value;
            const right = parseAdditive();
            if (typeof value === 'string' && typeof right === 'string') {
                value = operator === '>' ? value > right
                    : operator === '>=' ? value >= right
                        : operator === '<' ? value < right : value <= right;
            } else {
                const leftNumber = toNumber(value);
                const rightNumber = toNumber(right);
                value = operator === '>' ? leftNumber > rightNumber
                    : operator === '>=' ? leftNumber >= rightNumber
                        : operator === '<' ? leftNumber < rightNumber : leftNumber <= rightNumber;
            }
        }
        return value;
    }

    function parseEquality() {
        let value = parseComparison();
        while (match('==', '===', '!=', '!==')) {
            const operator = take().value;
            const right = parseComparison();
            const equal = value === right;
            value = operator === '==' || operator === '===' ? equal : !equal;
        }
        return value;
    }

    function parseAnd() {
        let value = parseEquality();
        while (match('&&')) {
            take();
            const right = parseEquality();
            value = Boolean(value && right);
        }
        return value;
    }

    function parseOr() {
        let value = parseAnd();
        while (match('||')) {
            take();
            const right = parseAnd();
            value = Boolean(value || right);
        }
        return value;
    }

    if (!input.trim()) throw new Error('Üres kifejezés.');
    const result = parseOr();
    if (peek().type !== 'eof') {
        throw new Error(`Váratlan elem a kifejezésben: "${peek().value}"`);
    }
    if (typeof result === 'number' && !Number.isFinite(result)) {
        throw new Error('A kifejezés eredménye nem érvényes szám.');
    }
    return result;
}
