from django.shortcuts import render
from django.contrib.auth.models import User
from rest_framework import generics, viewsets
from .serializers import UserSerializer, TaskSerializer, SubtaskSerializer, TaskMessageSerializer
from rest_framework.permissions import IsAuthenticated, AllowAny
from .models import Task, Subtask, TaskMessage
from django.db import models
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework import status
from django.db.models import Q

# Create your views here.

def user_can_access_task(user, task):
    return task.author_id == user.id or task.workers.filter(id=user.id).exists()

class CreateUserView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [AllowAny]

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes=[AllowAny]

class TaskViewSet(viewsets.ModelViewSet):
    queryset = Task.objects.all()
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Task.objects.all()
        user = self.request.user
        queryset = queryset.filter(
            models.Q(author=user) | models.Q(workers=user)
        ).distinct()
        return queryset

    @action(detail=True, methods=['put', 'patch'])
    def update_partial(self, request, pk=None):
        task = self.get_object()
        serializer = self.get_serializer(task, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def element(self, request, pk=None):
        task = self.get_object()
        serializer = self.get_serializer(task)
        return Response(serializer.data)

    @action(detail=True, methods=["get", "post"], url_path="messages")
    def messages(self, request, pk=None):
        task = self.get_object()

        if not user_can_access_task(request.user, task):
            return Response(
                {"detail": "Нет доступа к чату этой задачи."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if request.method == "GET":
            queryset = TaskMessage.objects.filter(task=task).select_related("author")
            serializer = TaskMessageSerializer(queryset, many=True)
            return Response(serializer.data)

        text = (request.data.get("text") or "").strip()
        if not text:
            return Response(
                {"detail": "Сообщение не может быть пустым."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        message = TaskMessage.objects.create(
            task=task,
            author=request.user,
            text=text,
        )
        serializer = TaskMessageSerializer(message)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def perform_create(self, serializer):
        if serializer.is_valid():
            serializer.save(author=self.request.user)
        else:
            print(serializer.errors)

    def destroy(self, request, *args, **kwargs):
        task = self.get_object()
        user = request.user

        if task.author == user:
            task.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)

        if task.workers.filter(id=user.id).exists():
            task.workers.remove(user)
            return Response(status=status.HTTP_204_NO_CONTENT)

        return Response(
            {"detail": "You cannot abandon this task."},
            status=status.HTTP_403_FORBIDDEN,
        )

class SubtaskViewSet(viewsets.ModelViewSet):
    queryset = Subtask.objects.all()
    serializer_class = SubtaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Subtask.objects.all()
        taskID = self.request.query_params.get('task_id', None)
        if taskID is not None:
            queryset = queryset.filter(task_id = taskID)
        return queryset

    def perform_create(self, serializer):
        serializer.save()



class TaskDelete(generics.DestroyAPIView):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Task.objects.filter(workers=user)