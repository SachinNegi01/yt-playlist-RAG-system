const mongoose = require('mongoose')

const playlistSchema = new mongoose.Schema({
    playlistId : {type: String, required : true, unique : true},
    url : {type: String, required : true},
    title : {type: String, required : true},
    channelTitle : {type: String},

}, {timestamps: true})

module.exports = mongoose.model('Playlist', playlistSchema);