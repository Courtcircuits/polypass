#!/bin/bash

TIMEFORMAT=%R
start=$(date +%s.%N)

john --format=raw-md5 md5.txt

end=$(date +%s.%N)
runtime=$(echo "$end - $start" | bc)
echo "Command took $runtime seconds"

john --show --format=Raw-MD5  ./md5.txt
