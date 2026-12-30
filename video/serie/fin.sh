# sh fin.sh <vidéo> <nom> : son à -14 LUFS, puis l'encodage
v=$1; ffmpeg -v error -y -i mix$v.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=192000,alimiter=limit=0.75:attack=2:release=60:level=disabled,aresample=48000" -c:a aac -b:a 256k mix$v.m4a
ffmpeg -v error -y -framerate 24 -i out$v/%04d.jpg -i mix$v.m4a -c:v libx264 -preset medium -crf 15 -maxrate 18M -bufsize 30M -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a copy -shortest -movflags +faststart $2
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames:format=duration,size -of csv=p=0 $2
