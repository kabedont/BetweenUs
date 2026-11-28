import {supabase} from './supabaseClient'
import imageCompression from 'browser-image-compression';

async function uploadImage(file){
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileName = `${Date.now()}_${safeName}`;

    const options = {
        maxSizeMB: 0.5,
        maxWidthOrHeight: 1200,
        useWebWorker: true
    };

    const compressedFile = await imageCompression(file,options);

    const {data, error} = await supabase
        .storage
        .from('galleries')
        .upload(fileName, compressedFile)
    if (error){
        console.error(error)
        return null
    }

    const{data: urlData} = supabase
        .storage
        .from('galleries')
        .getPublicUrl(fileName)

    return {
        publicUrl: urlData.publicUrl,
        filePath: fileName
    }
}

export default uploadImage