const mongoose = require('mongoose')

//mongoose connection
mongoose.connect(process.env.DBCONNECTIONSTRING).then(res => {
    console.log('MongoDB started...');

}).catch(err => {
    console.log('Error' + err);

})