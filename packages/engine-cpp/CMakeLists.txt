cmake_minimum_required(VERSION 3.20)
project(therapy_engine CXX)

# C++17 is the floor, and not an arbitrary one: std::variant and
# std::optional arrived with it, and the condition language is built on
# both. REQUIRED means the build fails loudly on an older compiler rather
# than producing a wall of template errors.
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

# Put the binaries somewhere predictable, so running them is one path
# whichever generator CMake picked.
set(CMAKE_RUNTIME_OUTPUT_DIRECTORY ${CMAKE_BINARY_DIR}/bin)

add_library(therapy_engine
    src/conditions.cpp
    src/rng.cpp
    src/techniques.cpp
)

target_include_directories(therapy_engine PUBLIC include)

# Warnings on, from the first file. They are cheapest to fix before there is
# any code to fix them in.
if(MSVC)
    target_compile_options(therapy_engine PRIVATE /W4 /permissive-)

    # The technique labels are Hebrew. MSVC reads a source file in the
    # system codepage unless told otherwise, and on a machine whose codepage
    # is not UTF-8 that turns every one of those strings into mojibake —
    # silently, with the build still green. /utf-8 sets both the source and
    # the execution character set.
    #
    # It goes on every target, not just the library, so a test that prints a
    # label agrees with the library that produced it.
    add_compile_options(/utf-8)
else()
    target_compile_options(therapy_engine PRIVATE -Wall -Wextra -Wpedantic)
endif()

enable_testing()

add_executable(conditions_test tests/conditions_test.cpp)
target_link_libraries(conditions_test PRIVATE therapy_engine)

add_test(NAME conditions COMMAND conditions_test)

add_executable(rng_test tests/rng_test.cpp)
target_link_libraries(rng_test PRIVATE therapy_engine)

add_test(NAME rng COMMAND rng_test)

add_executable(techniques_test tests/techniques_test.cpp)
target_link_libraries(techniques_test PRIVATE therapy_engine)

add_test(NAME techniques COMMAND techniques_test)
