// S01 preview — no database needed, no .env needed.
//   pnpm exec tsx tests/test-welcome-format.ts
import { formatEmployeeWelcome } from '../src/modules/sellers/seller.formatter.ts'
import {
    starterPermissions,
    advancedPermissions,
} from '../src/permissions/permission.presets.ts'
import { describePermissions } from '../src/permissions/permission.labels.ts'

const mavin = {
    storeName: 'mavin',
    businessName: 'mavin business',
    tagline: 'clothes',
    productCount: 17,
}

console.log('--------- STARTER ---------')
console.log(formatEmployeeWelcome(mavin, starterPermissions))

console.log('\n--------- ADVANCED ---------')
console.log(formatEmployeeWelcome(mavin, advancedPermissions))

console.log('\n--------- EDGE CASES ---------')
console.log('no permissions  :', JSON.stringify(describePermissions([])))
console.log('one permission  :', JSON.stringify(describePermissions(['products.read'])))
console.log('--- store_name missing, tagline missing, no permissions, 0 products ---')
console.log(
    formatEmployeeWelcome(
        { storeName: null, businessName: 'kemi foods', tagline: null, productCount: 0 },
        [],
    ),
)
