import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'

export async function promptPhoneNumber() {
    const readline = createInterface({
        input: stdin,
        output: stdout,
    })

    try {
        while (true) {
            const number = await readline.question(
                'Enter a phone number with country code (digits only): ',
            )

            if (/^[1-9]\d{7,14}$/.test(number)) {
                return number
            }

            console.log('Use 8–15 U+2013 digits, including the country code. No + or spaces.')
        }
    } finally {
        readline.close()
    }
}