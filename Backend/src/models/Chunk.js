const mongoose = require('mongoose')

const chunkSchema = new mongoose.Schema({
    video : {
        type: mongoose.Schema.Types.ObjectId,
        ref : 'Video',
        require: true,
        index: true
    },
    playlist: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Playlist',
        required: true,
        index: true 
    },
    text : {
        type: String,
        required: true
    },
    startTime: {
        type: Number,
        required: true 
    },
    endTime: {
        type: Number,
        required: true 
    },
    embedding: {
        type: [Number],
        required: true
    }
}, {timestamps : true});

module.exports = mongoose.model('Chunk', chunkSchema)