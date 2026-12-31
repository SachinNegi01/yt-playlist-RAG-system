const mongoose = require('mongoose')

const videoSchema = new mongoose.Schema({
    playlist : {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Playlist',
        required: true,
        index: true
    },
    videoId: {
        type: String,
        required: true
    },
    title: {
        type: String,
        required: true
    }
}, {timestamps: true});

module.exports = mongoose.model('Video', videoSchema);