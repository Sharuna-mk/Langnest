const mongoose = require('mongoose')
const dns = require('node:dns')

const configuredDnsServers = process.env.MONGODB_DNS_SERVERS
  ?.split(',')
  .map((server) => server.trim())
  .filter(Boolean)

if (configuredDnsServers?.length) {
    dns.setServers(configuredDnsServers)
} else if (
    process.env.NODE_ENV !== 'production' &&
    dns.getServers().some((server) => server === '127.0.0.1' || server === '::1')
) {
    dns.setServers(['1.1.1.1', '8.8.8.8'])
}

//mongoose connection
mongoose.connect(process.env.DBCONNECTIONSTRING).then(res => {
    console.log('MongoDB started...');

}).catch(err => {
    console.log('Error' + err);

})